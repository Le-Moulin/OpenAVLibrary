import unittest
from upstream import compare

class UpstreamTests(unittest.TestCase):
    def test_detects_changes_without_altering_baseline(self):
        lock={'paths':{'old':'1','same':'2','changed':'3'}}
        delta=compare(lock,{'same':'2','changed':'4','new':'5'})
        self.assertEqual({d['path']:d['status'] for d in delta},
                         {'changed':'modified','old':'removed','new':'added'})
        self.assertEqual(lock['paths']['changed'],'3')
