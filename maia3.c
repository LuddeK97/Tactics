// Maia-3 (5M) forward pass, one position at a time, WebAssembly SIMD, no libraries.
// The network and its architecture: CSSLab, University of Toronto, github.com/CSSLab/maia3 (AGPL-3.0). This file: AGPL-3.0.
#include <wasm_simd128.h>
#define D 256
#define FF 512
#define H 8
#define HD 32
#define L 8
#define G 64
#define IN 352
typedef v128_t V; typedef signed char i8;
extern unsigned char __heap_base; static unsigned char*hp;
static void*al(int n){hp=(unsigned char*)(((unsigned long)hp+15)&~15UL);void*p=hp;hp+=n;unsigned long need=((unsigned long)hp+65535)>>16;if(need>__builtin_wasm_memory_size(0))__builtin_wasm_memory_grow(0,need-__builtin_wasm_memory_size(0));return p;}
typedef struct{int n,m;float*w;}M;
static M tok,qkv[L],out[L],s2[L],s3[L],l1[L],l2[L],gab,pf,pt,pp,vh,vo;
static float *tokb,*lo,*hi,*s2b[L],*n1w[L],*n1b[L],*s3b[L],*n2w[L],*n2b[L],*l1b[L],*l2b[L],*r1[L],*r2[L],*nw,*nb,*lw,*lb,*vhb,*vob;
static float *inp,*x,*q,*t,*bias,*sc,*pk,*pv,*res; static unsigned char*file;
#define S(a) wasm_f32x4_splat(a)
#define ADD wasm_f32x4_add
#define MUL wasm_f32x4_mul
#define LD wasm_v128_load
#define ST wasm_v128_store
// y[rows][m] = x[rows][n] * w (packed: 8 columns together)
static void mm(const float*x,int lx,int rows,int n,const float*w,int m,float*y,int ly){
 for(int j=0;j<m;j+=8){const float*W=w+j*n;int r=0;
  for(;r+4<=rows;r+=4){const float*a=x+r*lx,*b=a+lx,*c=b+lx,*d=c+lx;V a0=S(0),a1=a0,b0=a0,b1=a0,c0=a0,c1=a0,d0=a0,d1=a0;const float*p=W;
   for(int i=0;i<n;i++,p+=8){V w0=LD(p),w1=LD(p+4),k=wasm_v128_load32_splat(a+i);a0=ADD(a0,MUL(k,w0));a1=ADD(a1,MUL(k,w1));k=wasm_v128_load32_splat(b+i);b0=ADD(b0,MUL(k,w0));b1=ADD(b1,MUL(k,w1));k=wasm_v128_load32_splat(c+i);c0=ADD(c0,MUL(k,w0));c1=ADD(c1,MUL(k,w1));k=wasm_v128_load32_splat(d+i);d0=ADD(d0,MUL(k,w0));d1=ADD(d1,MUL(k,w1));}
   float*o=y+r*ly+j;ST(o,a0);ST(o+4,a1);o+=ly;ST(o,b0);ST(o+4,b1);o+=ly;ST(o,c0);ST(o+4,c1);o+=ly;ST(o,d0);ST(o+4,d1);}
  for(;r<rows;r++){const float*a=x+r*lx;V a0=S(0),a1=a0;const float*p=W;for(int i=0;i<n;i++,p+=8){V k=wasm_v128_load32_splat(a+i);a0=ADD(a0,MUL(k,LD(p)));a1=ADD(a1,MUL(k,LD(p+4)));}float*o=y+r*ly+j;ST(o,a0);ST(o+4,a1);}}}
static inline V vexp(V v){v=wasm_f32x4_max(wasm_f32x4_min(v,S(88.f)),S(-87.f));V k=wasm_f32x4_nearest(MUL(v,S(1.44269504088896341f)));V r=wasm_f32x4_sub(wasm_f32x4_sub(v,MUL(k,S(0.693359375f))),MUL(k,S(-2.12194440e-4f)));
 V p=S(1.9875691500e-4f);p=ADD(MUL(p,r),S(1.3981999507e-3f));p=ADD(MUL(p,r),S(8.3334519073e-3f));p=ADD(MUL(p,r),S(4.1665795894e-2f));p=ADD(MUL(p,r),S(1.6666665459e-1f));p=ADD(MUL(p,r),S(5.0000001201e-1f));V r2=MUL(r,r);p=ADD(ADD(MUL(p,r2),r),S(1.f));
 return MUL(p,wasm_i32x4_shl(wasm_i32x4_add(wasm_i32x4_trunc_sat_f32x4(k),wasm_i32x4_splat(127)),23));}
static void gelu(float*a,int n){for(int i=0;i<n;i+=4){V v=LD(a+i),z=MUL(v,S(0.70710678118654752f)),u=wasm_f32x4_abs(z),k=wasm_f32x4_div(S(1.f),ADD(S(1.f),MUL(S(0.3275911f),u)));V p=S(1.061405429f);p=ADD(MUL(p,k),S(-1.453152027f));p=ADD(MUL(p,k),S(1.421413741f));p=ADD(MUL(p,k),S(-0.284496736f));p=ADD(MUL(p,k),S(0.254829592f));
  V e=wasm_f32x4_sub(S(1.f),MUL(MUL(p,k),vexp(wasm_f32x4_neg(MUL(u,u)))));e=wasm_v128_or(e,wasm_v128_and(z,S(-0.f)));ST(a+i,MUL(MUL(v,S(.5f)),ADD(S(1.f),e)));}}
static inline float hs(V v){return wasm_f32x4_extract_lane(v,0)+wasm_f32x4_extract_lane(v,1)+wasm_f32x4_extract_lane(v,2)+wasm_f32x4_extract_lane(v,3);}
static void add(float*a,const float*b,int rows,int n){for(int r=0;r<rows;r++,a+=n)for(int i=0;i<n;i+=4)ST(a+i,ADD(LD(a+i),LD(b+i)));}
static void ln(float*a,const float*w,const float*b,int rows,int n){for(int r=0;r<rows;r++,a+=n){V s=S(0);for(int i=0;i<n;i+=4)s=ADD(s,LD(a+i));V mu=S(hs(s)/n);s=S(0);for(int i=0;i<n;i+=4){V d=wasm_f32x4_sub(LD(a+i),mu);s=ADD(s,MUL(d,d));}V k=S(1.f/__builtin_sqrtf(hs(s)/n+1e-5f));for(int i=0;i<n;i+=4)ST(a+i,ADD(MUL(MUL(wasm_f32x4_sub(LD(a+i),mu),k),LD(w+i)),LD(b+i)));}}
// a = rms(a+b)
static void rms(float*a,const float*b,const float*w,int rows,int n){for(int r=0;r<rows;r++,a+=n,b+=n){V s=S(0);for(int i=0;i<n;i+=4){V d=ADD(LD(a+i),LD(b+i));ST(a+i,d);s=ADD(s,MUL(d,d));}V k=S(1.f/__builtin_sqrtf(hs(s)/n+1.1920929e-7f));for(int i=0;i<n;i+=4)ST(a+i,MUL(MUL(LD(a+i),k),LD(w+i)));}}
static unsigned char*rd;
static float*fv(int n){float*p=al(((n+7)&~7)*4);for(int i=0;i<((n+7)&~7);i++)p[i]=0;__builtin_memcpy(p,rd,n*4);rd+=n*4;return p;}
static M mv(int n,int m){int m8=(m+7)&~7;float s[8];M r={n,m8,al(n*m8*4)};unsigned char*sr=rd;rd+=m8*4;const i8*b=(const i8*)rd;for(int j=0;j<m8;j+=8){__builtin_memcpy(s,sr+j*4,32);V s0=LD(s),s1=LD(s+4);float*o=r.w+j*n;for(int i=0;i<n;i++,b+=8,o+=8){V h=wasm_i16x8_load8x8(b);ST(o,MUL(wasm_f32x4_convert_i32x4(wasm_i32x4_extend_low_i16x8(h)),s0));ST(o+4,MUL(wasm_f32x4_convert_i32x4(wasm_i32x4_extend_high_i16x8(h)),s1));}}rd=(unsigned char*)b;return r;}
void*memcpy(void*d,const void*s,unsigned long n){unsigned char*a=d;const unsigned char*b=s;while(n--)*a++=*b++;return d;}
void*memset(void*d,int c,unsigned long n){unsigned char*a=d;while(n--)*a++=c;return d;}
__attribute__((export_name("room"))) void*room(int n){hp=&__heap_base;x=al(64*D*4);q=al(64*3*D*4);t=al(64*FF*4);bias=al(H*4096*4);sc=al(4096*4);pk=al(64*HD*4);pv=al(64*HD*4);res=al((4352+8)*4);inp=al(64*IN*4);
 // weights first, then the file behind them (its place is free again afterwards)
 al(0);int fl=(5200000)*4;file=hp+fl;unsigned char*k=hp;hp=file;al(n+16);hp=k;return file;}
__attribute__((export_name("init"))) int init(int n){rd=file;lo=fv(128);hi=fv(128);tok=mv(IN,D);tokb=fv(D);gab=mv(G,4096);
 for(int l=0;l<L;l++){qkv[l]=mv(D,3*D);out[l]=mv(D,D);s2[l]=mv(D,G);s2b[l]=fv(G);n1w[l]=fv(G);n1b[l]=fv(G);s3[l]=mv(G,H*G);s3b[l]=fv(H*G);n2w[l]=fv(H*G);n2b[l]=fv(H*G);l1[l]=mv(D,FF);l1b[l]=fv(FF);l2[l]=mv(FF,D);l2b[l]=fv(D);r1[l]=fv(D);r2[l]=fv(D);}
 nw=fv(D);nb=fv(D);lw=fv(D);lb=fv(D);pf=mv(D,D);pt=mv(D,D);pp=mv(D,4);vh=mv(D,D);vhb=fv(D);vo=mv(D,3);vob=fv(3);return (rd-file)==n&&hp<=file;}
__attribute__((export_name("input"))) float*input(void){return inp;}
static void mean(const float*a,float*o){for(int i=0;i<D;i+=4){V s=S(0);for(int r=0;r<64;r++)s=ADD(s,LD(a+r*D+i));ST(o+i,MUL(s,S(1.f/64)));}}
// inp: 64 squares x 96 board values, 352 apart; the two ratings are filled in here
__attribute__((export_name("run"))) float*run(float es,float eo){
 for(int e=0;e<2;e++){float z=(e?eo:es);z=z<0?0:z>5000?5000:z;z/=5000;for(int i=0;i<128;i++){float v=z*lo[i]+(1-z)*hi[i];for(int s=0;s<64;s++)inp[s*IN+96+e*128+i]=v;}}
 mm(inp,IN,64,IN,tok.w,D,x,D);add(x,tokb,64,D);
 for(int l=0;l<L;l++){float a[D]__attribute__((aligned(16))),g[H*G]__attribute__((aligned(16)));
  mean(x,a);mm(a,D,1,D,s2[l].w,G,g,G);add(g,s2b[l],1,G);gelu(g,G);ln(g,n1w[l],n1b[l],1,G);float g2[H*G]__attribute__((aligned(16)));mm(g,G,1,G,s3[l].w,H*G,g2,H*G);add(g2,s3b[l],1,H*G);gelu(g2,H*G);ln(g2,n2w[l],n2b[l],1,H*G);mm(g2,G,H,G,gab.w,4096,bias,4096);
  mm(x,D,64,D,qkv[l].w,3*D,q,3*D);V f=S(0.17677669529663687f);
  for(int h=0;h<H;h++){const float*Q=q+h*HD,*K=Q+D,*Vv=K+D,*B=bias+h*4096;
   for(int j=0;j<64;j+=8)for(int i=0;i<HD;i++)for(int c=0;c<8;c++)pk[j*HD+i*8+c]=K[(j+c)*3*D+i];
   for(int j=0;j<HD;j+=8)for(int i=0;i<64;i++){ST(pv+j*64+i*8,LD(Vv+i*3*D+j));ST(pv+j*64+i*8+4,LD(Vv+i*3*D+j+4));}
   mm(Q,3*D,64,HD,pk,64,sc,64);
   for(int r=0;r<64;r++){float*s=sc+r*64;V mx=S(-1e30f);for(int i=0;i<64;i+=4){V v=ADD(MUL(LD(s+i),f),LD(B+r*64+i));ST(s+i,v);mx=wasm_f32x4_max(mx,v);}float m=wasm_f32x4_extract_lane(mx,0);for(int i=1;i<4;i++){float b=((float*)&mx)[i];if(b>m)m=b;}V o=S(m),sum=S(0);for(int i=0;i<64;i+=4){V v=vexp(wasm_f32x4_sub(LD(s+i),o));ST(s+i,v);sum=ADD(sum,v);}V k=S(1.f/hs(sum));for(int i=0;i<64;i+=4)ST(s+i,MUL(LD(s+i),k));}
   mm(sc,64,64,64,pv,HD,t+h*HD,D);}
  float*y=q;mm(t,D,64,D,out[l].w,D,y,D);rms(x,y,r1[l],64,D);
  mm(x,D,64,D,l1[l].w,FF,t,FF);add(t,l1b[l],64,FF);gelu(t,64*FF);mm(t,FF,64,FF,l2[l].w,D,y,D);add(y,l2b[l],64,D);rms(x,y,r2[l],64,D);}
 ln(x,nw,nb,64,D);float*F=q,*T=q+64*D;mm(x,D,64,D,pf.w,D,F,D);mm(x,D,64,D,pt.w,D,T,D);
 for(int r=0;r<64;r++)for(int c=0;c<64;c++){V s=S(0);for(int i=0;i<D;i+=4)s=ADD(s,MUL(LD(F+r*D+i),LD(T+c*D+i)));res[r*64+c]=hs(s)/16;}
 float pr[64]__attribute__((aligned(16)));mm(T+56*D,D,8,D,pp.w,8,pr,8);
 for(int a=0;a<8;a++)for(int b=0;b<8;b++)for(int p=0;p<4;p++)res[4096+a*32+b*4+p]=res[(48+a)*64+56+b]+pr[b*8+p]*16;
 float a[D]__attribute__((aligned(16))),b[D]__attribute__((aligned(16)));mean(x,a);ln(a,lw,lb,1,D);mm(a,D,1,D,vh.w,D,b,D);add(b,vhb,1,D);for(int i=0;i<D;i++)if(b[i]<0)b[i]=0;float o[8]__attribute__((aligned(16)));mm(b,D,1,D,vo.w,8,o,8);for(int i=0;i<3;i++)res[4352+i]=o[i]+vob[i];
 return res;}
