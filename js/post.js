// Linear-light composite. A short depth kernel shades contacts while a
// wider thresholded kernel scatters highlights. Geometry edges use MSAA.
const post = new T.Scene(),
  quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
let buffer
const composite = new T.ShaderMaterial({
  uniforms: {
    colorTex: { value: null },
    depthTex: { value: null },
    pixel: { value: new T.Vector2() },
    clock: { value: 0 },
    heat: { value: 0 },
    farPlane: { value: 80000 },
  },
  vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
 varying vec2 v;
 uniform sampler2D colorTex,depthTex;
 uniform vec2 pixel;
 uniform float clock,heat,farPlane;
 float depthAt(vec2 p){return exp2(texture2D(depthTex,p).x*log2(farPlane+1.))-1.;}
 void main(){
 float z=depthAt(v);
 vec2 p=v+heat*smoothstep(18.,70.,z)*vec2(.0006*sin(380.*v.y+clock*4.),.0008*sin(v.x*92.+v.y*41.-clock*3.));
 vec3 col=texture2D(colorTex,p).rgb;
 float occ=0.;vec3 glow=vec3(0.);
 for(int i=0;i<10;i++){
 float a=float(i)*2.4;
 vec2 d=vec2(cos(a),sin(a))*pixel*(2.+float(i));
 float gap=(z-depthAt(p+d))/max(z,.01);
 occ+=smoothstep(.004,.035,gap)*(1.-smoothstep(.05,.18,gap));
 glow+=max(texture2D(colorTex,p+2.*d).rgb-vec3(.82),vec3(0.));
 }
 col=col*(1.-occ*.034)+glow*.014;
 col=pow(max(col,vec3(.0)),vec3(1.055));col*=1.04-.33*dot(v-.5,v-.5);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
})
post.add(new T.Mesh(new T.PlaneGeometry(2, 2), composite))
function drawWorld() {
  if (quality < 2) {
    renderer.clear()
    renderer.render(world, camera)
    return
  }
  let w = canvas.width,
    h = canvas.height,
    u = composite.uniforms
  if (!buffer || buffer.width !== w || buffer.height !== h) {
    buffer?.dispose()
    buffer = new T.WebGLRenderTarget(w, h, {
      samples: quality > 2 ? 4 : 2,
      depthTexture: new T.DepthTexture(w, h),
      type: T.HalfFloatType,
    })
    u.pixel.value.set(1 / w, 1 / h)
    u.colorTex.value = buffer.texture
    u.depthTex.value = buffer.depthTexture
  }
  u.clock.value = time
  u.heat.value = G.loc === 2 ? 1 : 0
  renderer.setRenderTarget(buffer)
  renderer.clear()
  renderer.render(world, camera)
  renderer.setRenderTarget(null)
  renderer.clear()
  renderer.render(post, quadCam)
}
