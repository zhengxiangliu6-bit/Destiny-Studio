import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from astro import *
class Test(unittest.TestCase):
 def test_natal(self):
  d=datetime(2000,1,1,12,tzinfo=UTC); c=natal(d,0,0); self.assertAlmostEqual(c['asc'],11.37,places=2); self.assertAlmostEqual(c['planets']['Sun']['longitude'],280.37,places=2); self.assertEqual(c['sect'],'day'); self.assertAlmostEqual(c['fortune'],314.329,places=2); self.assertEqual(cycles(d,c)['profections'][25]['lord'],'Venus')
 def test_day(self):
  d=datetime(2000,1,1,12,tzinfo=UTC); c=natal(d,0,0); self.assertEqual(c['sect'],'day'); self.assertEqual(cycles(d,c)['firdaria'][0]['lord'],'Sun')
 def test_dignity(self):self.assertIn('exaltation',dignity('Mars',293))
 def test_transits(self):
  d=datetime(2000,1,1,12,tzinfo=UTC); c=natal(d,0,0); h=transits(d,c,datetime(2027,1,1,tzinfo=UTC),1); self.assertTrue(any(x['planet']=='Saturn' and x['target']=='Sun' and x['aspect']==90 for x in h))
if __name__=='__main__':unittest.main()
