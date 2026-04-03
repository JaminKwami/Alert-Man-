from django.db import migrations


class Migration(migrations.Migration):
    """Rename User.department FK to User.directorate (now points to departments.Directorate)."""

    dependencies = [
        ('accounts', '0002_initial'),
        ('departments', '0003_rename_to_division_and_directorate'),
    ]

    operations = [
        migrations.RenameField(
            model_name='user',
            old_name='department',
            new_name='directorate',
        ),
    ]
