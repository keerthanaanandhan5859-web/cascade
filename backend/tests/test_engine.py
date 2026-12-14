import unittest

from app.engine import CascadeEngine


class CascadeEngineTests(unittest.TestCase):
    def setUp(self):
        nodes = [
            {"id": "S", "name": "Substation", "type": "substation"},
            {"id": "P", "name": "Pump", "type": "water_pump", "requirements": {"power": {"min_working": 1}}},
            {"id": "W", "name": "Water Zone", "type": "water_zone", "population_served": 1200, "requirements": {"water": {"min_working": 1}}},
            {"id": "H", "name": "Hospital", "type": "hospital", "requirements": {"power": {"min_working": 1}, "water": {"min_working": 1}}},
            {"id": "S2", "name": "Backup supply", "type": "substation"},
        ]
        edges = [
            {"from": "S", "to": "P", "group": "power"},
            {"from": "P", "to": "W", "group": "water"},
            {"from": "W", "to": "H", "group": "water"},
            {"from": "S2", "to": "H", "group": "power"},
        ]
        self.engine = CascadeEngine(nodes, edges)

    def test_failure_propagates_through_dependencies(self):
        result = self.engine.simulate(["S"])
        self.assertEqual(set(result["failed_nodes"]), {"S", "P", "W", "H"})
        self.assertEqual(result["affected_population_estimate"], 1200)
        self.assertEqual(result["affected_hospitals"], 1)

    def test_protected_pump_stops_water_cascade(self):
        result = self.engine.simulate(["S"], protected_nodes=["P"])
        self.assertEqual(set(result["failed_nodes"]), {"S"})

    def test_unknown_asset_is_rejected(self):
        with self.assertRaises(ValueError):
            self.engine.simulate(["DOES_NOT_EXIST"])


if __name__ == "__main__":
    unittest.main()
