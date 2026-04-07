from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('reminders', '0001_initial'),
    ]

    operations = [
        migrations.AlterUniqueTogether(
            name='reminder',
            unique_together=set(),
        ),
    ]
