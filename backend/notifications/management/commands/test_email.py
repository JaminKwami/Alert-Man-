from django.core.management.base import BaseCommand
from django.core.mail import send_mail
from django.conf import settings


class Command(BaseCommand):
    help = 'Send a test email to verify SMTP / email backend configuration'

    def add_arguments(self, parser):
        parser.add_argument('recipient', type=str, help='Email address to send the test to')

    def handle(self, *args, **options):
        recipient = options['recipient']
        backend = settings.EMAIL_BACKEND

        self.stdout.write(f'Email backend : {backend}')
        self.stdout.write(f'EMAIL_HOST    : {settings.EMAIL_HOST}')
        self.stdout.write(f'EMAIL_PORT    : {settings.EMAIL_PORT}')
        self.stdout.write(f'FROM_EMAIL    : {settings.DEFAULT_FROM_EMAIL}')
        self.stdout.write(f'Sending to    : {recipient}')
        self.stdout.write('')

        try:
            send_mail(
                subject='[Alert Man] Test Email',
                message=(
                    'This is a test email from Alert Man.\n\n'
                    'If you received this, your email configuration is working correctly.\n\n'
                    f'Backend: {backend}\n'
                    f'Host: {settings.EMAIL_HOST}:{settings.EMAIL_PORT}\n'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[recipient],
                fail_silently=False,
            )
            self.stdout.write(self.style.SUCCESS('Test email sent successfully!'))
        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Failed to send: {e}'))
