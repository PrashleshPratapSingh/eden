import unittest
import numpy as np
from eden import train, score, experiment


class Signals(unittest.TestCase):
    def test_known_codes(self):
        identity = np.arange(4)
        self.assertEqual(score(identity, identity), 1)
        self.assertEqual(score(identity, (identity+1)%4), 0)
        self.assertEqual(score(np.zeros(4, dtype=int), identity), .25)

    def test_repeatable(self):
        np.testing.assert_array_equal(train(8), train(8))

    def test_learning_and_control(self):
        rows = experiment(4)
        self.assertTrue(all(r["scrambled"] == .25 for r in rows))
        self.assertGreater(np.mean([r["paired"] for r in rows]), .75)
