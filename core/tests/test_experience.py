import unittest,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from experience import experience
class Experience(unittest.TestCase):
 def test_offline(self):
  d=json.loads((Path(__file__).resolve().parents[1]/'examples/demo-data.json').read_text(encoding="utf-8")); h=experience(d,{'stage':1,'completed':[],'hypotheses':[{'claim':'</script><script>alert(1)</script>','period':'test'}]});self.assertIn('archive-data',h);self.assertNotIn('</script><script>alert(1)</script>',h);self.assertIn('\\u003c/script',h);self.assertIn('localStorage',h);self.assertNotIn('src="https:',h)
