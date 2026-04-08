from django.core.management.base import BaseCommand
from django_celery_beat.models import PeriodicTask, IntervalSchedule
import json


class Command(BaseCommand):
    help = 'Set up periodic email health check task'

    def add_arguments(self, parser):
        parser.add_argument(
            '--interval-hours',
            type=int,
            default=24,
            help='Interval in hours between health checks (default: 24)'
        )
        parser.add_argument(
            '--disable',
            action='store_true',
            help='Disable the periodic task instead of creating/updating it'
        )

    def handle(self, *args, **options):
        interval_hours = options['interval_hours']
        disable = options['disable']

        task_name = 'email-health-check'

        # Try to get existing task
        task = PeriodicTask.objects.filter(name=task_name).first()

        if disable:
            if task:
                task.enabled = False
                task.save()
                self.stdout.write(self.style.SUCCESS(f'Disabled periodic email health check task'))
            else:
                self.stdout.write(self.style.WARNING('No email health check task found to disable'))
            return

        # Create or update interval schedule
        schedule, created = IntervalSchedule.objects.get_or_create(
            every=interval_hours,
            period=IntervalSchedule.HOURS,
        )

        if created:
            self.stdout.write(f'Created interval schedule: every {interval_hours} hours')

        # Create or update periodic task
        if task:
            task.interval = schedule
            task.enabled = True
            task.save()
            self.stdout.write(self.style.SUCCESS(f'Updated existing email health check task'))
        else:
            task = PeriodicTask.objects.create(
                name=task_name,
                task='notifications.tasks.run_email_health_check',
                interval=schedule,
                enabled=True,
            )
            self.stdout.write(self.style.SUCCESS(f'Created new email health check task'))

        self.stdout.write(f'Task will run every {interval_hours} hours')
        self.stdout.write('Make sure Celery Beat is running: celery -A alertman beat --loglevel=info')