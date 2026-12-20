"""Self-contained offline explorer. No network or model calls."""
import json, html, argparse
from pathlib import Path
from render import render

def experience(data, session):
    base=render(data,session)
    # Encode data as inert JSON, escaping HTML script delimiters.
    payload=json.dumps({'data':data,'session':session},ensure_ascii=False).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
    return base.replace('</html>', '<script type="application/json" id="archive-data">'+payload+'</script><script>'+Path(__file__).with_name('experience.js').read_text(encoding='utf-8')+'</script></html>').replace('</style>', '''
    .explore{padding:20px;margin:18px 0;border:1px solid #bda16c55;border-radius:16px;background:#17244388}.chips{display:flex;flex-wrap:wrap;gap:8px}.detail{white-space:pre-wrap;padding:14px 0}.timeline{display:flex;gap:6px;overflow:auto;padding:12px 0}.timeline button{min-width:110px;flex-shrink:0}textarea{width:100%;min-height:90px;background:#080d20;color:#eee5d4;border:1px solid #bda16c77;border-radius:8px;padding:12px;font:inherit}button:disabled{opacity:.35;cursor:not-allowed}button:focus-visible{outline:2px solid white}header{letter-spacing:3px;margin-bottom:16px}section h1{font-size:clamp(24px,5vw,40px)}@media print{section[hidden]{display:block!important}nav,button,progress,.draft-controls{display:none!important}body{background:white;color:black}h1,small{color:black}.explore{background:white}}
    </style>''')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('data');p.add_argument('output');p.add_argument('--session');a=p.parse_args()
    read=lambda p:json.loads(Path(p).read_text(encoding='utf-8-sig'))
    Path(a.output).write_text(experience(read(a.data),read(a.session) if a.session else {}),encoding='utf-8')
