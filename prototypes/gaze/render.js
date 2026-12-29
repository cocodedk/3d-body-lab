// Orthographic ray/sphere intersection. Shade in the inverse-rotated local eye frame.
globalThis.makeEyeView = function(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if (!gl) return null;
  const program=gl.createProgram();
  function shader(type,source) {
    const sh=gl.createShader(type);
    gl.shaderSource(sh,source);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    void main() {
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform vec2 size;
    uniform vec4 leftQ,rightQ;
    out vec4 pixel;
    vec3 rotate(vec4 q,vec3 p){
      return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
    }
    void main(){
      float r=min(size.x/8.8,size.y/2.75);
      vec2 p=(gl_FragCoord.xy-size*.5)/r;
      bool left=p.x>0.;
      p.x-=(left?1.:-1.)*8./3.;
      float rr=dot(p,p);
      if(rr>1.){
        float shadow=exp(-4.*max(0.,dot(p+vec2(-.04,.21),p+vec2(-.04,.21))-1.));
        pixel=vec4(0.,0.,0.,.42*shadow);
        return;
      }
      vec3 n=vec3(p,sqrt(max(0.,1.-rr)));
      vec4 q=left?leftQ:rightQ;
      vec3 eye=rotate(vec4(-q.xyz,q.w),n);
      float rho=length(eye.xy)/.48;
      float a=atan(eye.y,eye.x);
      float fiber=.5+.24*sin(88.*a+sin(7.*rho))+.17*cos(137.*a+3.*rho)+.09*sin(227.*a);
      vec3 iris=mix(vec3(.035,.145,.16),vec3(.23,.71,.60),fiber);
      iris=mix(iris,vec3(.60,.54,.27)*fiber,1.-smoothstep(.34,.67,rho));
      iris*=1.-.77*smoothstep(.82,.99,rho);
      iris=mix(vec3(.012,.029,.045),iris,smoothstep(.33,.37,rho));
      vec3 base=mix(iris,vec3(.99,.967,.92),smoothstep(.98,1.015,rho));
      if(eye.z<0.) base=vec3(.99,.967,.92);
      float light=max(0.,dot(n,normalize(vec3(-.32,.68,.73))));
      vec3 color=base*(vec3(.51,.57,.63)+light*.45+n.z*.09);
      color+=vec3(.75,.91,1.)*.22*pow(1.-n.z,3.);
      color+=vec3(.92,.97,1.)*(.92*exp(-480.*dot(p+vec2(.17,-.23),p+vec2(.17,-.23)))
        +.28*exp(-30.*dot(p+vec2(.23,-.27),p+vec2(.23,-.27))));
      pixel=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=name=>gl.getUniformLocation(program,name);
  const [size,l,r]=['size','leftQ','rightQ'].map(loc);
  return eyes=>{
    const d=Math.min(2,devicePixelRatio);
    const w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
    if(canvas.width!==w||canvas.height!==h) {canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.uniform2f(size,w,h);
    gl.uniform4fv(l,Gaze.rotation(eyes[0]));
    gl.uniform4fv(r,Gaze.rotation(eyes[1]));
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
};
