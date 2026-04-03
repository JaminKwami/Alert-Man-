import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('correspondence', '0001_initial'),
        ('departments', '0002_directorate'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='correspondence',
            name='venue',
            field=models.CharField(blank=True, max_length=300),
        ),
        migrations.AddField(
            model_name='correspondence',
            name='directorate',
            field=models.ForeignKey(
                blank=True, null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='correspondence',
                to='departments.directorate',
            ),
        ),
        migrations.AddField(
            model_name='correspondence',
            name='individual_recipients',
            field=models.ManyToManyField(
                blank=True,
                related_name='recipient_correspondence',
                to=settings.AUTH_USER_MODEL,
            ),
        ),
    ]
