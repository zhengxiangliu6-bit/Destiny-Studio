import unittest,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from context_packet import context
class Context(unittest.TestCase):
 def test_context(self):
  p=context(json.loads((ROOT/'examples/demo-data.json').read_text(encoding="utf-8")))
  for t in p['themes'].values():
   self.assertTrue(t['dispositor_chains']);self.assertTrue(all(r in p['facts'] for r in t['aspect_refs']))
   for c in t['dispositor_chains'].values():self.assertLessEqual(len(c['chain']),4)
