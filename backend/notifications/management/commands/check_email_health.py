from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from accounts.models import User
from departments.models import AlertRecipient
from notifications.models import EmailHealthCheck
from notifications.utils import create_notification


class Command(BaseCommand):
    help = 'Test email delivery to all staff and alert recipients, track health status'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be tested without actually sending emails'
        )
        parser.add_argument(
            '--notify-admins',
            action='store_true',
            default=True,
            help='Notify admins of email failures'
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        notify_admins = options['notify_admins']

        self.stdout.write('Starting email health check...')

        # Get all recipients to test
        recipients = self.get_all_recipients()

        if dry_run:
            self.stdout.write(f'DRY RUN: Would test {len(recipients)} email addresses')
            for email, name, recipient_type in recipients:
                self.stdout.write(f'  - {email} ({name}) - {recipient_type}')
            return

        total_tested = 0
        successful = 0
        failed = 0
        failures = []

        for email, name, recipient_type in recipients:
            total_tested += 1
            self.stdout.write(f'Testing: {email} ({name})')

            # Create health check record
            health_check = EmailHealthCheck.objects.create(
                recipient_email=email,
                recipient_name=name,
                recipient_type=recipient_type,
                status=EmailHealthCheck.Status.PENDING
            )

            # Send test email
            success, error_msg = self.send_test_email(email, name)

            if success:
                health_check.status = EmailHealthCheck.Status.SUCCESS
                health_check.last_successful_at = timezone.now()
                successful += 1
                self.stdout.write(self.style.SUCCESS(f'  ✓ Success'))
            else:
                health_check.status = EmailHealthCheck.Status.FAILURE
                health_check.error_message = error_msg
                failed += 1
                failures.append((email, name, error_msg))
                self.stdout.write(self.style.ERROR(f'  ✗ Failed: {error_msg}'))

            health_check.save()

        # Summary
        self.stdout.write('\n' + '='*50)
        self.stdout.write(f'Email Health Check Complete')
        self.stdout.write(f'Total tested: {total_tested}')
        self.stdout.write(self.style.SUCCESS(f'Successful: {successful}'))
        if failed > 0:
            self.stdout.write(self.style.ERROR(f'Failed: {failed}'))

        # Notify admins of failures
        if failed > 0 and notify_admins:
            self.notify_admins_of_failures(failures)

    def get_all_recipients(self):
        """Get all email addresses that should receive notifications"""
        recipients = []

        # System users (staff)
        users = User.objects.filter(is_active=True).exclude(email='')
        for user in users:
            recipients.append((user.email, user.full_name, f'User ({user.role})'))

        # Alert recipients
        alert_recipients = AlertRecipient.objects.filter(is_active=True).exclude(email='')
        for recipient in alert_recipients:
            recipients.append((recipient.email, recipient.name, f'Alert Recipient ({recipient.recipient_type})'))

        return recipients

    def send_test_email(self, email, name):
        """Send a test email and return (success, error_message)"""
        try:
            send_mail(
                subject='[Alert Man] Email Health Check',
                message=(
                    f'Dear {name},\n\n'
                    'This is an automated email health check from Alert Man.\n'
                    'If you received this email, your email address is working correctly.\n\n'
                    'This check ensures that important correspondence notifications '
                    'will reach you successfully.\n\n'
                    'Best regards,\n'
                    'Alert Man System'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=False,
            )
            return True, None
        except Exception as e:
            return False, str(e)

    def notify_admins_of_failures(self, failures):
        """Notify all admin users about email delivery failures"""
        admins = User.objects.filter(is_active=True, role=User.Role.ADMIN)

        failure_summary = '\n'.join([
            f'- {email} ({name}): {error}'
            for email, name, error in failures[:10]  # Limit to first 10 failures
        ])

        if len(failures) > 10:
            failure_summary += f'\n... and {len(failures) - 10} more failures'

        message = (
            f'Email delivery failures detected during health check:\n\n'
            f'{failure_summary}\n\n'
            f'Total failures: {len(failures)}\n\n'
            f'Please check the email configuration and recipient addresses.'
        )

        for admin in admins:
            create_notification(
                recipient=admin,
                notification_type='email_failure',
                title='Email Delivery Issues Detected',
                message=message
            )

        self.stdout.write(f'Notified {admins.count()} admin(s) about {len(failures)} email failures')