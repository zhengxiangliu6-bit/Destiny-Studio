import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from advanced import *
from render import render
class Advanced(unittest.TestCase):
 def setUp(self):
  self.d=datetime(2000,1,1,12,tzinfo=UTC);self.c=natal(self.d,0,0);self.cy=cycles(self.d,self.c)
 def test_l2(self):
  for lot,rows in releasing_l2(self.cy).items():
   self.assertEqual(rows[0]['start'],self.cy['zr_l1'][lot][0]['start']);self.assertTrue(all(a['end']==b['start'] for a,b in zip(rows,rows[1:])))
 def test_progression(self):
  r=progressions(self.d,self.c,self.d,1);self.assertAlmostEqual(r[0]['solar_arc'],0);self.assertTrue(.8<r[1]['solar_arc']<1.2)
 def test_render(self):
  h=render({'natal':self.c,'cycles':self.cy},{'narratives':{'1':'<script>bad</script>'}});self.assertEqual(h.count('<section hidden>'),7);self.assertIn('&lt;script&gt;bad',h);self.assertNotIn('<script>bad',h)
