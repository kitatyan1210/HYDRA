#version 330
in vec4 paint;
in vec3 world,normal,local;
out vec4 finalColor;
uniform vec3 eye, config;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
void main(){
 vec3 n=normalize(normal),v=normalize(eye-world);
 if(dot(n,v)<0.)n=-n;
 vec3 l=normalize(vec3(-.5,.77,-.38)),r=reflect(-v,n);
 float rim=pow(1.-max(dot(n,v),0.),3.);
 float grain=hash(floor(local*97.));
 float light=clamp(dot(l,n),0.,1.);
 vec3 c=paint.rgb;
 if(config.x==1.)c=mix(c,vec3(.84,.45,.18),.36);
 if(config.y>0.)c*=vec3(1.,.36,.24);
 float spec=pow(max(0.,dot(r,l)),23.);
 c*=vec3(.32,.42,.55)+light*.57+grain*.09;
 c+=vec3(.5,.71,.89)*(rim*.20+spec*.58+max(0.,r.y)*.13);
 if(config.z==-1.){
   float f=hash(floor(local*5.6));
   c*=.68+.26*f+.25*grain;
   c+=vec3(.01,.54,.88)*smoothstep(.982,1.,f)*.52;
 }
 if(config.z==-2.)c*=.57+.1*hash(floor(world*3.));
 if(paint.a>.92)c=paint.rgb*(1.16+.38*light);
 if(config.z==-3.){
   vec2 p=world.xz;
   float wet=smoothstep(.15,.68,sin(p.x*.82)+cos(p.y*1.4)*.41+grain*.23);
   float glow=pow(max(0.,1.-abs(r.y-.41)),7.);
   c=vec3(.095,.134,.186)+grain*.042+wet*(vec3(.135,.18,.24)*glow+.06);
   c*=.7+.3*smoothstep(.006,.012,abs(fract(p.x*.19+sin(p.y*6.)*.009+grain*.005)-.5));
   c+=vec3(.27,.11,.03)*wet*pow(max(0.,cos(p.x*1.1)),36.)*.56;
 }
 if(config.z==8.)c=config.y>0.?vec3(1.,.23,.08):vec3(.14,.75,1.)*(.5+light*.5+rim);
 float fog=1.-exp(-.00021*dot(world-eye,world-eye));
 finalColor=vec4(mix(c,vec3(.27,.35,.46),fog),1.);
}
