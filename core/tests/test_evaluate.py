import unittest,sys,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'scripts'))
from evaluate import aggregate,WEIGHTS
class Evaluation(unittest.TestCase):
 def test_cases(self):
  c=json.loads((ROOT/'evals/cases.json').read_text(encoding='utf-8'));self.assertEqual(len({x['id'] for x in c}),10)
 def test_aggregate(self):
  m=[{'id':'x','arm':'A'}];r={'id':'x','scores':WEIGHTS.copy(),'hard_failure':False};self.assertEqual(aggregate(m,[r])['A']['mean'],100)
 def test_incomplete(self):
  with self.assertRaises(ValueError):aggregate([{'id':'x','arm':'A'}],[])
 def test_duplicate(self):
  r={'id':'x','scores':WEIGHTS.copy(),'hard_failure':False}
  with self.assertRaises(ValueError):aggregate([{'id':'x','arm':'A'}],[r,r])
