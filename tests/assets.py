import requests,io,concurrent.futures,os
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
def get(pair):
 i,k=pair
 try:
  d=requests.get('https://api.polyhaven.com/files/'+k).json()
  url=(d['tonemapped'] if i<5 else d['Diffuse']['1k']['jpg'])['url']
  r=requests.get(url);r.raise_for_status()
  im=Image.open(io.BytesIO(r.content));im.draft('RGB',(4096,2048));im.thumbnail((4096,2048));im.save('assets/'+str(i)+'.webp',quality=86)
  print(i,k,im.size,flush=True)
 except Exception as e: print(k,e)
keys='alps_field horn-koppe_snow kloofendal_43d_clear rainforest_trail autumn_forest_02 grass_ground snow_02 sand_02 forest_ground_04 leaves_forest_ground rock_face bark_brown_01 wood_table'.split()
os.makedirs('assets',exist_ok=True)
open('CREDITS.md','w').write('# Assets\n\nThree.js r180 and addons (MIT) https://github.com/mrdoob/three.js/tree/r180\n\nPoly Haven, [CC0](https://polyhaven.com/license), resized and encoded as WebP\n\n'+''.join('- assets/%s.webp https://polyhaven.com/a/%s\n'%(i,k) for i,k in enumerate(keys)))
with concurrent.futures.ThreadPoolExecutor(2) as p:list(p.map(get,enumerate(keys)))
