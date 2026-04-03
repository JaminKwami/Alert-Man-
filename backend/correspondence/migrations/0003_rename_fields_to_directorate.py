from django.db import migrations


class Migration(migrations.Migration):
    """
    Rename FK fields on Correspondence and Assignment to match the model renames:
      correspondence.directorate  (→ old Directorate, now Division) → division
      correspondence.department   (→ old Department, now Directorate) → directorate
      assignment.assigned_to_department (→ old Department, now Directorate)
                                                                    → assigned_to_directorate
    """

    dependencies = [
        ('correspondence', '0002_correspondence_venue_directorate_recipients'),
        ('departments', '0003_rename_to_division_and_directorate'),
        ('accounts', '0003_rename_department_to_directorate'),
    ]

    operations = [
        migrations.RenameField(
            model_name='correspondence',
            old_name='directorate',
            new_name='division',
        ),
        migrations.RenameField(
            model_name='correspondence',
            old_name='department',
            new_name='directorate',
        ),
        migrations.RenameField(
            model_name='assignment',
            old_name='assigned_to_department',
            new_name='assigned_to_directorate',
        ),
    ]
