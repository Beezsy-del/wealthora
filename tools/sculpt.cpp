// Build once with: c++ -std=c++17 -O3 tools/sculpt.cpp -o /tmp/sculpt && /tmp/sculpt > sculpts.js
// Implicit surfaces for joined shells. Coordinates match the site's y-down mesh space.
#include <cmath>
#include <algorithm>
#include <iostream>
#include <vector>
#include <string>
using namespace std;
struct V{
 double x,y,z;
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(double a)const{return {x*a,y*a,z*a};}
 double len()const{return sqrt(x*x+y*y+z*z);}
};
double pos(double x){return max(0.,x);}
double blend(double a,double b,double k){double q=pos(k-abs(a-b));return min(a,b)-q*q/(4*k);}
double cut(double a,double b,double k){return -blend(-a,b,k);}
double ell(V p,double a,double b,double c){
 return (V{p.x/a,p.y/b,p.z/c}.len()-1)*min({a,b,c});
}
double box(V p,double a,double b,double c,double r){
 double x=abs(p.x)-a+r,y=abs(p.y)-b+r,z=abs(p.z)-c+r;
 return V{pos(x),pos(y),pos(z)}.len()+min(0.,max({x,y,z}))-r;
}
double profile(double x,double y,double w,double h,double r){
 x=abs(x)-w+r;y=abs(y)-h+r;
 return sqrt(pos(x)*pos(x)+pos(y)*pos(y))+min(0.,max(x,y))-r;
}
double pod(V p){
 // Swept teardrop joining the pressure chamber to its offset stalk.
 double x=p.x,y=p.y,z=p.z;
 double d=ell({x,y+.33*x,z-.09*x},79,64,67);
 double h=clamp((y-10)/145,0.,1.);
 double stalk=box({x-46-4*h,y-84,z-4},23-2*h,80,24-2*h,20);
 d=blend(d,stalk,33);
 d=blend(d,ell({x+59,y-20,z+2},42,35,40),16);
 d=cut(d,box({x-49,y-102,z-32},12,30,12,11),3);
 // Recess the outer acoustic vent into the shell, with a radiused bezel.
 double u=(x-30)-.68*(y+17),v=(y+17)+.68*(x-30);
 d=cut(d,max(hypot(pos(abs(u)-13),v)-13.,60-z),2.1);
 // Closed, flat foot for the metal contact band.
 return max(d,y-150);
}
double galaxy(V p){
 double x=p.x,y=p.y,z=p.z;
 double face=ell({x-.085*y,y+.16*x,z-7},86,96,70);
 double back=ell({x+22,y-13,z+32},74,75,60);
 double nose=ell({x+69,y-42,z+34},44,42,42);
 double d=blend(blend(face,back,24),nose,18);
 double u=(x-1)+.26*(y+52),v=(y+52)-.26*(x-1);
 return cut(d,max(hypot(pos(abs(u)-18),v)-8.,56-z),1.7);
}
double cradle(V p){
 // Top is y=0. Two bowl-shaped cavities with tapered charging wells.
 double x=abs(p.x),y=p.y,z=p.z;
 double outline=profile(x,z,204,87,73);
 double d=profile(outline+64,y-53,64,70,62);
 d=-blend(-d,y,9);
 double well=blend(ell({x-94,y+8,z+6},79,72,62),ell({x-122,y-39,z-13},28,66,28),16);
 return cut(d,well,5);
}
double lid(V p){
 double d=box({p.x,p.y+39,p.z},204,39,85,36);
 return cut(d,ell({abs(p.x)-94,p.y-11,p.z},83,69,63),5);
}
double mouse(V p,bool master){
 double x=p.x,y=p.y,z=p.z,t=y/270;
 double width=154+12*t-13*exp(-pow((t+.18)*3,2));
 double side=x/width;
 double end=profile(x,y,width,267,131);
 double top=99+25*t-68*t*t-27*side*side+(master?29+side*38:0);
 double d=-blend(-end,top-z,68);
 d=-blend(-d,z+83,19);
 if(master){
   double wing=ell({x+142,y-19,z+60},112,171,25);
   d=blend(d,wing,33);
   d=cut(d,ell({x+192,y+15,z-7},77,138,61),18);
 }
 // Split the click plates along the same curved joint as the finish.
 // The moulded lip follows the dome instead of floating above it.
 double joint=y+49.4-.048*267*pow(x/154,2);
 double groove=min(abs(joint),joint<0?abs(x):1000.);
 d=cut(d,max(groove-2.6,top-z-6.5),1.45);
 // Wheel cavity. Shape continues below the buttons.
 double slot=profile(x,y+141,27,66,23);
 d=cut(d,max(slot,13-z),5);
 return d;
}
double pad(V p){
 double x=abs(p.x),y=p.y,z=p.z;
 // Contour from shoulder to grip. Keep a flat seat under each button.
 double t=clamp((y+56)/279,0.,1.);
 double dx=x-(184+57*t),dz=z+31*t;
 double r=94-45*t*t;
 double grip=ell({dx,y-clamp(y,-64.,172.),dz},r,r*1.31,r*.79);
 double bridge=box({x,y+61,z+2},235,93,63,50);
 double d=blend(bridge,grip,52);
 d=blend(d,ell({x-91,y-53,z-19},67,65,44),23);
 d=blend(d,box({x-175,y+50,z-29},89,90,47,44),29);
 d=cut(d,ell({x-91,y-53,z-86},52,52,43),5);
 d=cut(d,box({x,y+87,z-83},110,65,33,17),5);
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)if(abs(i)+abs(j)==1){
    double step=p.x<0?31:44;
    double button=sqrt(pow(x-181-step*i,2)+pow(y+55-step*j,2))-18;
    d=cut(d,max(button,42-z),3);
 }
 return d;
}
string encode(const vector<unsigned char>& data){
 const char* a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
 string out;
 unsigned v=0;int bits=0;
 for(auto i:data){
   v=(v<<8)|i;bits+=8;
   while(bits>=6){bits-=6;out+=a[(v>>bits)&63];}
 }
 if(bits)out+=a[(v<<(6-bits))&63];
 while(out.size()%4)out+='=';
 return out;
}
// Surface nets: store one sub-cell sample and the three crossing flags per cell.
// Neighbouring quads are reconstructed at load time, so triangle indices cost no bytes.
template<class F> void bake(const char* name,V origin,double step,int w,int h,int l,F f){
 vector<unsigned char> data;
 vector<double> grid(w*h*l);
 auto at=[&](int x,int y,int z){return origin+V{double(x),double(y),double(z)}*step;};
 for(int z=0;z<l;z++)for(int y=0;y<h;y++)for(int x=0;x<w;x++)grid[x+w*(y+h*z)]=f(at(x,y,z));
 int stride[]={1,w,w*h};
 V axis[]={{1,0,0},{0,1,0},{0,0,1}};
 for(int z=0;z<l-1;z++)for(int y=0;y<h-1;y++)for(int x=0;x<w-1;x++){
   int i=x+w*(y+h*z),flags=0,count=0;
   V q{};
   bool a=grid[i]<0;
   if((grid[i+1]<0)==a&&(grid[i+w]<0)==a&&(grid[i+w+1]<0)==a&&(grid[i+w*h]<0)==a&&
      (grid[i+1+w*h]<0)==a&&(grid[i+w+w*h]<0)==a&&(grid[i+1+w+w*h]<0)==a)continue;
   for(int k=0;k<3;k++)for(int mask=0;mask<8;mask++)if(!(mask&(1<<k))){
     V p={double(mask&1),double((mask>>1)&1),double(mask>>2)};
     int j=i+int(p.x)+w*(int(p.y)+h*int(p.z));double u=grid[j],v=grid[j+stride[k]];
     if((u<0)==(v<0))continue;
     q=q+p+axis[k]*(u/(u-v));count++;
     if(!mask)flags|=1<<k;
   }
   if(!count)continue;
   if(!x||!y||!z||x>=w-2||y>=h-2||z>=l-2){cerr<<name<<" clipped"<<endl;exit(1);}
   q=q*(1./count);
   V p=at(x,y,z)+q*step;
   auto diff=[&](V d){d=d*(step*.72);return f(p+d)-f(p-d);};
   V n={diff(axis[0]),diff(axis[1]),diff(axis[2])};
   n=n*(1/max(.00001,n.len()));
   double ao=0;
   for(double r:{5.,12.,26.,52.})ao+=clamp(1-f(p+n*r)/r,0.,1.)*.14;
   data.insert(data.end(),{(unsigned char)x,(unsigned char)y,(unsigned char)z});
   for(double val:{q.x,q.y,q.z,n.x*.5+.5,n.y*.5+.5,n.z*.5+.5})data.push_back(round(val*255));
   data.push_back((int(round(ao*30))<<3)|flags);
 }
 cerr<<name<<" "<<data.size()/10<<" vertices"<<endl;
 cout<<name<<":["<<origin.x<<","<<origin.y<<","<<origin.z<<","<<step<<",'"<<encode(data)<<"'],\n";
}
int main(){
 cout<<"// Generated by tools/sculpt.cpp. Do not edit by hand.\nconst shells={\n";
 bake("pod",{-110,-85,-75},1.85,114,139,86,pod);
 bake("galaxy",{-123,-110,-105},2.1,109,107,94,galaxy);
 bake("cradle",{-220,-18,-107},3.45,130,47,64,cradle);
 bake("lid",{-220,-90,-99},3.65,123,31,58,lid);
 bake("pad",{-330,-194,-138},3.65,184,130,68,pad);
 bake("mouse",{-190,-284,-100},3.45,115,168,70,[](V p){return mouse(p,false);});
 bake("master",{-278,-284,-112},3.45,139,168,83,[](V p){return mouse(p,true);});
 cout<<"};\n";
}
