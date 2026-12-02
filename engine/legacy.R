# Algorithms specific to Isoplot 3.75, adapted from Kenneth R. Ludwig/BGC VBA.
# Source sections: RobustReg.bas, Means.bas, Dates.bas, Argon.bas and Pub.bas.
# GPL-3.0. All simulations use the seed selected by worker.R.
wm<-function(x,s){w<-1/s^2;m<-sum(w*x)/sum(w);q<-sum(((x-m)/s)^2);df<-length(x)-1;list(mean=m,sigma=1/sqrt(sum(w)),chi2=q,mswd=if(df>0)q/df else NA,probability=if(df>0)pchisq(q,df,lower.tail=FALSE) else NA,df=df)}
jac<-function(fun,x){y<-fun(x);J<-matrix(0,length(y),length(x));for(i in seq_along(x)){h<-max(abs(x[i])*1e-5,1e-8);a<-b<-x;a[i]<-a[i]+h;b[i]<-b[i]-h;J[,i]<-(fun(a)-fun(b))/(2*h)};J}
cov3<-function(r){s<-r[c(2,4,6)];rho<-if(length(r)>=9)r[7:9] else c(0,0,0);R<-diag(3);R[1,2]<-R[2,1]<-rho[1];R[1,3]<-R[3,1]<-rho[2];R[2,3]<-R[3,2]<-rho[3];diag(s)%*%R%*%diag(s)}
median_ci<-function(x){x<-sort(x);n<-length(x);if(n<3)stop('La mediana con límites requiere al menos tres valores');if(n<=25){u<-as.integer(substr('11111222333444556667778',n-2,n-2));L<-as.integer(substr('0304050607070809091011111213131414151616171818',2*(n-3)+1,2*(n-3)+2));k<-n-L+1}else{k<-max(1,round((n+1-1.96*sqrt(n))/2));u<-k};list(median=median(x),lower=x[k],upper=x[n+1-u],confidence=1-pbinom(k-1,n,.5)-pbinom(u-1,n,.5),n=n)}
biweight<-function(x,tuning=9){
  n<-length(x);if(n<2)stop('Biweight requiere dos o más valores');mu<-median(x);sigma<-median(abs(x-mu));if(sigma==0)return(list(mean=mu,sigma=0,error95=0,iterations=0))
  if(!tuning%in%c(6,9))stop('Tuning debe ser 6 o 9')
  for(it in 1:100){u<-(x-mu)/(tuning*sigma);good<-abs(u)<1;v<-x[good]-mu;u<-u[good];a<-sum((1-u^2)*(1-5*u^2));b<-sum(v^2*(1-u^2)^4);if(a==0)stop('Biweight degenerado');nextmu<-mu+sum(v*(1-u^2)^2)/a;nextsig<-sqrt(n*b)/abs(a);if(abs(nextmu-mu)<1e-10*max(1,abs(mu))&&abs(nextsig-sigma)<1e-10*max(1,sigma)){mu<-nextmu;sigma<-nextsig;break};mu<-nextmu;sigma<-max(nextsig,.Machine$double.eps)}
  if(it==100)stop('Biweight no converge')
  T<-if(n<=3)47.2 else if(n==4)4.736 else {w<-n-4.358;1.96+.401/sqrt(w)+1.17/w+.0185/w^2}
  list(mean=mu,sigma=sigma,error95=T*sigma/sqrt(n),iterations=it,uncertaintyMethod=if(tuning==9)'Ludwig empirical Monte Carlo calibration' else 'Original empirical calibration also applied at tuning=6')
}
robust<-function(X,method='theil',trials=1000){
  estimate<-function(P){n<-nrow(P);if(length(unique(P[,1]))<2)stop('No hay X distintos');sl<-ints<-numeric();if(method=='siegel'){for(i in 1:n){j<-which(P[,1]!=P[i,1]);if(length(j)){b<-(P[j,2]-P[i,2])/(P[j,1]-P[i,1]);sl<-c(sl,median(b));ints<-c(ints,P[i,2]-median(b)*P[i,1])}}}else{for(i in 1:(n-1))for(j in (i+1):n)if(P[i,1]!=P[j,1]){b<-(P[j,2]-P[i,2])/(P[j,1]-P[i,1]);sl<-c(sl,b);ints<-c(ints,P[i,2]-b*P[i,1])}};c(intercept=median(ints),slope=median(sl))}
  fit<-estimate(X);B<-matrix(NA,trials,2);valid<-0;for(i in 1:trials){p<-X[sample(nrow(X),replace=TRUE),,drop=FALSE];if(length(unique(p[,1]))>1){valid<-valid+1;B[valid,]<-estimate(p)}}
  if(valid<max(50,trials*.8))stop('Demasiadas réplicas bootstrap degeneradas');list(coefficients=fit,lower95=apply(B[1:valid,,drop=FALSE],2,quantile,.025),upper95=apply(B[1:valid,,drop=FALSE],2,quantile,.975),method=method,successfulTrials=valid,requestedTrials=trials)
}
thratio<-function(t,g){l0<-getlambda(230);l4<-getlambda(234);-expm1(-l0*t)+l0/(l0-l4)*(g-1)*(-expm1(-(l0-l4)*t))}
thage<-function(a,g){f<-function(t)thratio(t,g)-a;hi<-2;grid<-seq(0,hi,length.out=501);v<-vapply(grid,f,0.0);k<-which(v[-length(v)]*v[-1]<=0);if(!length(k))stop('Th-U: edad fuera del dominio 0–2000 ka');uniroot(f,c(grid[k[1]],grid[k[1]+1]),tol=1e-12)$root}
plateau<-function(X,minGas=.6,minProb=.05){
  n<-nrow(X);if(n<3)stop('Se necesitan al menos tres pasos');if(any(X[,1]<=0))stop('Gas por paso debe ser positivo');fraction<-X[,1]/sum(X[,1]);mid<-cumsum(fraction)-fraction/2;best<-NULL
  for(i in 1:(n-2))for(j in (i+2):n){idx<-i:j;f<-sum(fraction[idx]);if(f<minGas)next;r<-wm(X[idx,2],X[idx,3]);if(r$probability<minProb)next;fit<-lm(X[idx,2]~mid[idx],weights=1/X[idx,3]^2);slope<-coef(fit)[2];slopeSigma<-sqrt(solve(crossprod(cbind(1,mid[idx])/X[idx,3]))[2,2]);if(abs(slope)>1.96*slopeSigma)next
    if(length(idx)>=6&&any(abs(X[c(i,j),2]-r$mean)>1.8*X[c(i,j),3]))next
    if(length(idx)>=9){s1<-(X[i+1,2]-X[i,2])/(mid[i+1]-mid[i]);s2<-(X[j,2]-X[j-1,2])/(mid[j]-mid[j-1]);e1<-sqrt(sum(X[c(i,i+1),3]^2))/abs(mid[i+1]-mid[i]);e2<-sqrt(sum(X[c(j-1,j),3]^2))/abs(mid[j]-mid[j-1]);if(abs(s1)>1.8*e1&&abs(s2)>1.8*e2&&sign(s1)==sign(s2))next}
    if(is.null(best)||f>best$gasFraction)best<-c(r,list(indices=idx,gasFraction=f,slope=unname(slope),slopeSigma=slopeSigma))
  };if(is.null(best))stop('Ningún intervalo cumple los criterios de meseta');best
}
tuffzirc<-function(X,minGroup=5){
  if(nrow(X)<8)stop('TuffZirc requiere al menos ocho análisis');order<-order(X[,1],decreasing=TRUE);Y<-X[order,,drop=FALSE];n<-nrow(Y);threshold<-1.5*max(mean(Y[,2]),1.4826*(1+5/(n-2))*sqrt(median(Y[,2]^2)));large<-Y[,2]>threshold;groups<-list();lastEnds<-integer()
  for(i in 1:(n-1)){if(large[i])next;idx<-i;lastGood<-i;lastProb<-1;for(j in (i+1):n){if(large[j])next;trial<-c(idx,j);w<-wm(Y[trial,1],Y[trial,2]);if(w$probability<.025&&w$chi2>2.25)break;idx<-trial;lastGood<-j;lastProb<-w$probability};if(length(idx)>1&&!lastGood%in%lastEnds){groups[[length(groups)+1]]<-list(indices=idx,probability=lastProb);lastEnds<-c(lastEnds,lastGood)};if(lastGood==n)break}
  if(!length(groups))stop('No se encuentra un grupo coherente');sizes<-vapply(groups,function(g)length(g$indices),0L);bestGroups<-which(sizes==max(sizes));best<-groups[[bestGroups[which.max(vapply(groups[bestGroups],function(g)g$probability,0.0))]]]$indices
  if(length(best)<minGroup)stop('No se encuentra un grupo coherente del tamaño mínimo');c(median_ci(Y[best,1]),list(indices=order[best],rejectedLargeErrors=order[large],algorithm='Ludwig ExtractCoherentGroup; chi2 threshold 2.25 follows original implementation'))
}
youngest<-function(X,trials=10000,rank=1){if(rank<1||rank>nrow(X))stop('Orden de zircon inválido');z<-replicate(trials,sort(rnorm(nrow(X),X[,1],X[,2]))[rank]);h<-hist(z,breaks=50,plot=FALSE);list(mode=h$mids[which.max(h$counts)],median=median(z),mean=mean(z),lower95=unname(quantile(z,.025)),upper95=unname(quantile(z,.975)),rank=rank,trials=trials)}
stratigraphy<-function(X,trials=5000,useries=FALSE){
  n<-nrow(X);draw<-matrix(NA,trials,n);accepted<-attempts<-0;maxAttempts<-max(100000,trials*1000)
  if(!useries){current<-cummax(pmax(0,X[,1]));for(b in 1:(trials+2000)){for(i in 1:n){lo<-if(i==1)0 else current[i-1];hi<-if(i==n)Inf else current[i+1];a<-pnorm(lo,X[i,1],X[i,2]);z<-pnorm(hi,X[i,1],X[i,2]);if(z-a<1e-15)stop('Orden estratigráfico incompatible con los errores asignados');current[i]<-qnorm(runif(1,a,z),X[i,1],X[i,2])};if(b>2000)draw[b-2000,]<-current};accepted<-trials;attempts<-trials+2000
  }else{while(accepted<trials&&attempts<maxAttempts){attempts<-attempts+1;z<-numeric(n);ok<-TRUE;for(i in 1:n){r<-rnorm(2);a<-X[i,1]+X[i,2]*r[1];g<-X[i,3]+X[i,4]*((if(ncol(X)>4)X[i,5] else 0)*r[1]+sqrt(1-(if(ncol(X)>4)X[i,5] else 0)^2)*r[2]);t<-tryCatch(thage(a,g)*1000,error=function(e)NA);if(!is.finite(t)||t<0||(i>1&&t<z[i-1])){ok<-FALSE;break};z[i]<-t};if(ok){accepted<-accepted+1;draw[accepted,]<-z}};if(accepted<trials)stop('Muestreo estratigráfico Th-U insuficiente: aumenta la compatibilidad de los datos o cambia el orden')}
  list(median=apply(draw,2,median),lower95=apply(draw,2,quantile,.025),upper95=apply(draw,2,quantile,.975),mean=colMeans(draw),intervals=if(n>1)apply(draw[,-1,drop=FALSE]-draw[,-n,drop=FALSE],2,quantile,c(.025,.5,.975)) else NULL,trials=trials,attempts=attempts,algorithm=if(useries)'Correlated-ratio rejection sampler, ka' else 'Ordered truncated-normal Gibbs; 2000 burn-in draws')
}
plane_fit<-function(X){
  init<-coef(lm(X[,5]~X[,1]+X[,3]));objective<-function(b){v<-X[,6]^2+b[2]^2*X[,2]^2+b[3]^2*X[,4]^2-2*b[2]*X[,8]*X[,2]*X[,6]-2*b[3]*X[,9]*X[,4]*X[,6]+2*b[2]*b[3]*X[,7]*X[,2]*X[,4];if(any(v<=0))return(1e100);sum((X[,5]-b[1]-b[2]*X[,1]-b[3]*X[,3])^2/v)}
  fit<-optim(init,objective,method='BFGS',hessian=TRUE,control=list(reltol=1e-12,maxit=5000));if(fit$convergence!=0)stop('El plano no converge');df<-nrow(X)-3;if(df<=0)stop('Grados de libertad insuficientes');list(parameters=setNames(fit$par,c('c','a','b')),covariance=2*solve(fit$hessian),chi2=fit$value,mswd=fit$value/df,df=df,probability=pchisq(fit$value,df,lower.tail=FALSE))
}
xymean<-function(X){W<-matrix(0,2,2);b<-c(0,0);for(i in 1:nrow(X)){p<-X[i,];C<-matrix(c(p[2]^2,p[2]*p[4]*p[5],p[2]*p[4]*p[5],p[4]^2),2);I<-solve(C);W<-W+I;b<-b+I%*%p[c(1,3)]};C<-solve(W);m<-as.vector(C%*%b);q<-0;for(i in 1:nrow(X)){p<-X[i,];I<-solve(matrix(c(p[2]^2,p[2]*p[4]*p[5],p[2]*p[4]*p[5],p[4]^2),2));v<-p[c(1,3)]-m;q<-q+as.numeric(t(v)%*%I%*%v)};df<-2*nrow(X)-2;list(mean=m,covariance=C,chi2=q,mswd=if(df)q/df else NA,probability=if(df)pchisq(q,df,lower.tail=FALSE) else NA)}
legacy_dispatch<-function(method,X,opt){
  number<-function(k,d)if(is.null(opt[[k]]))d else as.numeric(opt[[k]])
  switch(method,
    median=median_ci(X[,1]),biweight=biweight(X[,1],number('tuning',9)),
    theil=robust(X,'theil',number('trials',1000)),siegel=robust(X,'siegel',number('trials',1000)),
    xymean=xymean(X),plane=plane_fit(X),
    plateau=plateau(X,number('minGas',.6),number('minProbability',.05)),
    tuffzirc=tuffzirc(X,number('minGroup',5)),youngest=youngest(X,number('trials',10000),number('rank',1)),
    strata=stratigraphy(X,number('trials',5000),FALSE),strataU=stratigraphy(X,number('trials',1000),TRUE),
    utility=utility_dispatch(opt[['utility']],X,opt),
    stop('Algoritmo clásico desconocido')
  )
}
legacy_plot<-function(result,X,method){
  if(method=='legacy-growth'){plot(result[,'Pb206Pb204'],result[,'Pb207Pb204'],type='l',col='#12677b',xlab='206Pb/204Pb',ylab='207Pb/204Pb',main='Crecimiento Pb común de una etapa');return(invisible(NULL))}
  if(method=='legacy-curve'){plot(X[,1],X[,2],xlab='X',ylab='Y',main='Curva paramétrica sobre datos');lines(result[,'x'],result[,'y'],col='#12677b',lwd=2);return(invisible(NULL))}
  if(method%in%c('legacy-iso238','legacy-iso235','legacy-mcRegression','legacy-mcConcordia')){plot(X[,1],X[,3],xlab='X',ylab='Y',main=method);fit<-york(X);abline(a=fit$a[1],b=fit$b[1],col='#12677b');return(invisible(NULL))}
  if(method=='legacy-planeConcordia'){plot(X[,1],X[,3],xlab='238U/206Pb',ylab='207Pb/206Pb',main='Concordia planar 3D');return(invisible(NULL))}
  if(method=='legacy-plateauchron'){plot(NA,xlim=c(0,1),ylim=range(result$stepAgesMa-2*result$stepSigmaMa,result$stepAgesMa+2*result$stepSigmaMa),xlab='Fracción acumulada 39Ar',ylab='Edad (Ma)',main='PlateauChron');cumulative<-c(0,cumsum(X[,1])/sum(X[,1]));for(k in seq_along(result$indices)){i<-result$indices[k];rect(cumulative[i],result$stepAgesMa[k]-result$stepSigmaMa[k],cumulative[i+1],result$stepAgesMa[k]+result$stepSigmaMa[k],col='#12677b30',border='#12677b')};abline(h=result$ageMa);return(invisible(NULL))}
  if(method%in%c('legacy-plane')){pairs(X[,c(1,3,5),drop=FALSE],main='Plano 3D');return(invisible(NULL))}
  if(method%in%c('legacy-theil','legacy-siegel')){plot(X[,1],X[,2],xlab='X',ylab='Y');abline(a=result$coefficients[1],b=result$coefficients[2],col='#12677b');return(invisible(NULL))}
  if(method=='legacy-plateau'){agespectrum(X,plateau=FALSE,show.colourbar=FALSE);abline(h=result$mean,col='#12677b');return(invisible(NULL))}
  plot(seq_len(nrow(X)),X[,1],xlab='Medición',ylab='Valor',main=method)
  if(ncol(X)>1&&all(X[,2]>0))arrows(seq_len(nrow(X)),X[,1]-X[,2],seq_len(nrow(X)),X[,1]+X[,2],angle=90,code=3,length=.03,col='gray50')
  if(is.list(result)&&!is.null(result$median)&&length(result$median)==1)abline(h=result$median,col='#12677b')
}
