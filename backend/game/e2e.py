"""Opt-in browser checks. Run with npm run test:play on Windows with Edge."""
import subprocess

from django.conf import settings
from django.test import LiveServerTestCase

from .models import Bay, Flight


class PlayBrowserTests(LiveServerTestCase):
    host = '127.0.0.1'

    def test_registration_to_return(self):
        # Use Django's temporary test DB, never an existing pilot's session.
        subprocess.run(
            ['node', 'tests/play-flow.cjs', self.live_server_url],
            cwd=settings.BASE_DIR.parent, check=True, timeout=600,
        )
        bay = Bay.objects.get()
        self.assertEqual(bay.user.username, '試験A07')
        self.assertEqual((bay.kit, bay.coins, bay.wins, bay.active_id), (5, 3300, 1, None))
        flight = Flight.objects.get()
        self.assertEqual((flight.bay_id, flight.kit, flight.win, flight.reward),
                         (bay.pk, 5, True, 800))
