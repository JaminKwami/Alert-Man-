from django.db import migrations


class Migration(migrations.Migration):
    """
    Rename models:
      Directorate (parent/top-level) → Division   (db_table: directorates → divisions)
      Department  (unit)             → Directorate (db_table: departments → directorates)
    Also renames the FK field on the unit model from 'directorate' to 'division'.
    related_names on User (headed_directorates → headed_divisions,
    secretarial_departments → secretarial_directorates, headed_departments → headed_directorates)
    are Python-only and do not require SQL; Django handles them via the RenameModel.
    """

    dependencies = [
        ('departments', '0002_directorate'),
        # Required so that RenameModel auto-updates FK references in these apps:
        ('accounts', '0002_initial'),
        ('correspondence', '0002_correspondence_venue_directorate_recipients'),
    ]

    operations = [
        # 1. Rename the parent model (Directorate → Division)
        migrations.RenameModel(
            old_name='Directorate',
            new_name='Division',
        ),
        # 2. Rename its table
        migrations.AlterModelTable(
            name='division',
            table='divisions',
        ),
        # 3. Rename the FK column on old-Department that pointed to old-Directorate
        migrations.RenameField(
            model_name='department',
            old_name='directorate',
            new_name='division',
        ),
        # 4. Rename the unit model (Department → Directorate)
        migrations.RenameModel(
            old_name='Department',
            new_name='Directorate',
        ),
        # 5. Rename its table
        migrations.AlterModelTable(
            name='directorate',
            table='directorates',
        ),
    ]
