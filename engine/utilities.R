# Classical worksheet utility adapters. Ages follow original function units: Ma or ka.
getlambda<-function(mass){nuclides<-c('232'='Th232','235'='U235','238'='U238','234'='U234','230'='Th230','231'='Pa231','87'='Rb87','147'='Sm147','187'='Re187','176'='Lu176','40'='K40');name<-nuclides[as.character(as.integer(mass))];if(is.na(name))stop('Nuclido no admitido');IsoplotR:::lambda(name)[1]*if(mass%in%c(230,234,231))1000 else 1}
root_age<-function(fun,target,limits=c(0,4600)){grid<-seq(limits[1],limits[2],length.out=1001);v<-vapply(grid,function(t)fun(t)-target,0.0);if(v[1]==0)return(grid[1]);idx<-which(v[-length(v)]*v[-1]<=0);if(!length(idx))stop('No hay una solución de edad dentro del dominio');uniroot(function(t)fun(t)-target,c(grid[idx[1]],grid[idx[1]+1]),tol=1e-10)$root}
make_diseq<-function(a4=1,a0=1,a1=1){diseq(U48=list(x=a4,sx=0,option=1),ThU=list(x=a0,sx=0,option=1),PaU=list(x=a1,sx=0,option=1))}
ratio_diseq<-function(t,a4=1,a0=1,a1=1,ratio='Pb206U238'){as.numeric(age2ratio(t,ratio=ratio,d=make_diseq(a4,a0,a1)))[1]}
ratio76<-function(t){if(abs(t)<1e-8)return(getlambda(235)/getlambda(238)/IsoplotR:::iratio('U238U235')[1]);expm1(getlambda(235)*t)/expm1(getlambda(238)*t)/IsoplotR:::iratio('U238U235')[1]}
age7corr<-function(v){r8<-v[1];r76<-v[2];common<-v[3];R<-IsoplotR:::iratio('U238U235')[1];root_age(function(t)expm1(getlambda(235)*t)/R-common*expm1(getlambda(238)*t),r8*(r76-common))}
age8corr<-function(v){root_age(function(t)expm1(getlambda(238)*t)-v[4]*v[3]*expm1(getlambda(232)*t),v[1]-v[4]*v[3]*v[2])}
single_stage<-function(t,ratio){if(!ratio%in%0:2)stop('WhichRatio debe ser 0, 1 o 2');l8<-getlambda(238);l5<-getlambda(235);l2<-getlambda(232);R<-IsoplotR:::iratio('U238U235')[1];T0<-pbparams[6];mu<-pbparams[4];c(pbparams[1]+mu*(exp(l8*T0)-exp(l8*t)),pbparams[2]+mu/R*(exp(l5*T0)-exp(l5*t)),pbparams[3]+mu*pbparams[5]*(exp(l2*T0)-exp(l2*t)))[ratio+1]}
single_stage_age<-function(a,b){R<-IsoplotR:::iratio('U238U235')[1];T0<-pbparams[6];root_age(function(t)(exp(getlambda(235)*T0)-exp(getlambda(235)*t))/(exp(getlambda(238)*T0)-exp(getlambda(238)*t))/R,(b-pbparams[2])/(a-pbparams[1]),c(-500,T0-.01))}
utility_dispatch<-function(name,X,opt){
  external<-identical(opt[['external']],'true');inv<-identical(opt[['inverse']],'true')
  if(name=='Biweight')return(biweight(X[,1]))
  if(name=='MAD')return(median(abs(X[,1]-median(X[,1]))))
  if(name=='WtdAv')return(weightedmean(X,detect.outliers=FALSE,plot=FALSE,oerr=1))
  if(name=='xyWtdAv')return(xymean(X))
  if(startsWith(name,'York')){f<-york(X);return(switch(name,YorkSlope=f$b[1],YorkSloperErr95=qt(.975,nrow(X)-2)*f$b[2],YorkInter=f$a[1],YorkInterErr95=qt(.975,nrow(X)-2)*f$a[2],YorkMSWD=f$mswd,YorkProb=f$p.value))}
  if(name%in%c('Concordia','ConcordiaTW')){d<-read.data(X,method='U-Pb',format=if(name=='Concordia')1 else 2,ierr=1);return(IsoplotR:::concordia_age(d,exterr=external))}
  if(name=='ConvertConc'){
    d<-read.data(X,method='U-Pb',format=if(inv)2 else 1,ierr=1);return(data2york(d,type=if(inv)1 else 2))
  }
  if(name=='AlphaMS'){
    out<-lapply(1:nrow(X),function(i){p<-X[i,];v<-p[c(1,3,5)];f<-function(z)c(1/z[1],z[2]/z[1],z[3]/z[1]);J<-jac(f,v);C<-J%*%cov3(p)%*%t(J);r<-f(v);s<-sqrt(diag(C));c(r[1],s[1],r[2],s[2],r[3],s[3],C[1,2]/prod(s[1:2]),C[1,3]/prod(s[c(1,3)]),C[2,3]/prod(s[2:3]))});return(do.call(rbind,out))
  }
  if(name=='CorrThU'){
    return(do.call(rbind,lapply(1:nrow(X),function(i){p<-X[i,];d<-p[1:9];s<-p[10:18];v<-c(d[c(1,3,5)],s[c(1,3,5)]);f<-function(z){a<-z[4]/z[1];if(a>=1)stop('Fracción detrítica U >= 1');c((z[5]-a*z[2])/(1-a),(z[6]-a*z[3])/(1-a))};J<-jac(f,v);C<-matrix(0,6,6);C[1:3,1:3]<-cov3(d);C[4:6,4:6]<-cov3(s);E<-J%*%C%*%t(J);r<-f(v);c(r[1],sqrt(E[1,1]),r[2],sqrt(E[2,2]),E[1,2]/sqrt(E[1,1]*E[2,2]))})))
  }
  if(name=='Th230AgeAndInitial'){
    return(do.call(rbind,lapply(1:nrow(X),function(i){p<-X[i,];f<-function(v){t<-thage(v[1],v[2]);c(t*1000,1+(v[2]-1)*exp(getlambda(234)*t))};J<-jac(f,p[c(1,3)]);E<-matrix(c(p[2]^2,p[2]*p[4]*p[5],p[2]*p[4]*p[5],p[4]^2),2);C<-J%*%E%*%t(J);r<-f(p[c(1,3)]);c(ageKa=r[1],sigmaKa=sqrt(C[1,1]),initial234238=r[2],sigmaInitial=sqrt(C[2,2]),rho=C[1,2]/sqrt(C[1,1]*C[2,2]))})))
  }
  rows<-lapply(seq_len(nrow(X)),function(i){v<-X[i,];switch(name,
    Age7corr=age7corr(v),Age8Corr=age8corr(v),
    AgeEr7Corr={z<-v[c(2,4,6)];s<-v[c(3,5,7)];sqrt(sum((jac(age7corr,z)*s)^2))},
    AgeEr8Corr={z<-v[c(2,4,6,8)];s<-v[c(3,5,7,9)];sqrt(sum((jac(age8corr,z)*s)^2))},
    AgePb6U8=log1p(v[1])/getlambda(238),AgePb7U5=log1p(v[1])/getlambda(235),AgePb8Th2=log1p(v[1])/getlambda(232),
    AgePb76=root_age(ratio76,v[1]),AgeErPb76={t<-root_age(ratio76,v[1]);as.numeric(v[2]/jac(function(x)ratio76(x[1]),t))},
    Pb76=ratio76(v[1]),La232=getlambda(232)/1e6,La235=getlambda(235)/1e6,La238=getlambda(238)/1e6,U238U235=IsoplotR:::iratio('U238U235')[1],
    Lambda=getlambda(v[1])/1e6,HalfLife=log(2)/getlambda(v[1])*1e6,
    DisEq68ratio=ratio_diseq(v[1],v[2],v[3]),DisEq75ratio=ratio_diseq(v[1],a1=v[2],ratio='Pb207U235'),
    DisEq76ratio=ratio_diseq(v[1],v[2],v[3],v[4],ratio='Pb207Pb206'),
    DisEq68age=root_age(function(t)ratio_diseq(t,v[2],v[3]),v[1]),DisEq75age=root_age(function(t)ratio_diseq(t,a1=v[2],ratio='Pb207U235'),v[1]),
    DisEqPbPbAge=root_age(function(t)ratio_diseq(t,v[2],v[3],v[4],ratio='Pb207Pb206'),v[1],c(.00001,4600)),
    SingleStagePbR=single_stage(v[1],as.integer(v[2])),SingleStagePbT=single_stage_age(v[1],v[2]),
    SingleStagePbMu={t<-single_stage_age(v[1],v[2]);(v[1]-pbparams[1])/(exp(getlambda(238)*pbparams[6])-exp(getlambda(238)*t))},
    InitU234U238=1+(v[2]-1)*exp(getlambda(234)*v[1]/1000),U234U238ar=1+(v[2]-1)*exp(-getlambda(234)*v[1]/1000),
    U234age=log((v[2]-1)/(v[1]-1))/getlambda(234)*1000,
    Th230Age=thage(v[1],v[2])*1000,Th230238ar={g<-1+(v[2]-1)*exp(-getlambda(234)*v[1]/1000);thratio(v[1]/1000,g)},
    ModelAge={mass<-c(87,147,187,176)[as.integer(v[3])];ratio<-(v[2]-v[5])/(v[1]-v[4]);if(ratio<=-1)stop('Edad modelo fuera de dominio');log1p(ratio)/getlambda(mass)},
    ChiSquare=pchisq(v[1]*v[2],v[2],lower.tail=FALSE),StudentsT=qt(.975,v[1]),Gaussian=rnorm(1,v[1],v[2]),
    GaussCorr={z<-rnorm(2);c(v[1]+v[2]*z[1],v[3]+v[4]*(v[5]*z[1]+sqrt(1-v[5]^2)*z[2]))},
    Drnd=signif(v[1],as.integer(v[2])),Ernd={digits<-2-floor(log10(abs(v[2])));c(value=round(v[1],digits),error=round(v[2],digits))},
    stop('Utilidad desconocida'))})
  rows<-lapply(rows,function(v)if(length(v)==1)unname(v) else v)
  if(length(rows)==1)rows[[1]] else rows
}
