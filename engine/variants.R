# Worksheet compatibility variants. Sources: Pub.bas, UPb.bas, RobustReg.bas,
# Argon.bas, cMC.bas and Dates.bas supplied with Isoplot 3.75 (GPL-3).
ratio76_growth<-function(t,end=0){l5<-getlambda(235);l8<-getlambda(238);R<-IsoplotR:::iratio('U238U235')[1];if(abs(t-end)<1e-7)return(l5/l8*exp((l5-l8)*end)/R);(exp(l5*t)-exp(l5*end))/(exp(l8*t)-exp(l8*end))/R}
age76_growth<-function(r,end=0)root_age(function(t)ratio76_growth(t,end),r,c(-4000,10000))
age4corr<-function(v){f<-1-v[3]/v[2];if(v[2]<=0||f<=0)stop('La fracción radiogénica debe ser positiva');log1p(v[1]*f)/getlambda(238)}
lambda_variance<-function(fun,masses){
  sum(vapply(masses,function(mass){name<-c('238'='U238','235'='U235','234'='U234','230'='Th230','232'='Th232')[[as.character(mass)]];v<-IsoplotR:::lambda(name);if(v[2]==0)return(0);h<-max(v[1]*1e-5,1e-12);on.exit(settings('lambda',name,x=v[1],e=v[2]),add=TRUE);settings('lambda',name,x=v[1]+h,e=v[2]);a<-fun();settings('lambda',name,x=v[1]-h,e=v[2]);b<-fun();settings('lambda',name,x=v[1],e=v[2]);((a-b)/(2*h)*v[2])^2},0.0))
}
anchored_age<-function(v,lower=0,tw=FALSE){
  x<-v[1];y<-v[2];if(tw){y0<-1/x;x<-y/x*IsoplotR:::iratio('U238U235')[1];y<-y0};a0<-expm1(getlambda(235)*lower);b0<-expm1(getlambda(238)*lower);if(abs(x-a0)<1e-14)stop('Punto y anclaje no definen una cuerda');b<-(y-b0)/(x-a0);a<-b0-b*a0;roots<-concordia_roots(b,a);roots<-roots[roots>lower+1e-4];if(!length(roots))stop('No existe intercepto superior al anclaje');max(roots)
}
model_age<-function(v,depleted=FALSE,decay=0){
  kind<-as.integer(v[3]);if(!kind%in%1:4)stop('Mtype debe ser 1, 2, 3 o 4');lambda<-if(decay>0)decay*1e6 else unlist(original$modelageparams[[kind]])[1]*1e6;age<-function(f){q<-1+(v[2]-f*v[5])/(v[1]-f*v[4]);if(!is.finite(q)||q<=0)stop('Edad modelo fuera del dominio');log(q)/lambda};t<-age(1);if(!depleted)return(unname(t));if(kind!=2)stop('Manto empobrecido requiere Sm-Nd (Mtype=2)');for(i in 1:100){old<-t;epsilon<-.25*(t/1000)^2-3*t/1000+8.5;t<-age(1+epsilon/1e4);if(abs(t-old)<.01)break};if(i==100)stop('Edad de manto empobrecido no converge');list(ageMa=t,initialRatio=v[2]-v[1]*expm1(lambda*t),epsilonCHUR=epsilon,iterations=i)
}
base_utility_dispatch<-utility_dispatch
utility_dispatch<-function(name,X,opt){
  number<-function(k,d)if(is.null(opt[[k]]))d else as.numeric(opt[[k]]);flag<-function(k)identical(opt[[k]],'true');external<-flag('external');outSigma<-number('outputSigma',1)
  errout<-function(s,value){s<-s*outSigma;if(flag('percentOutput')){if(value==0)stop('No se puede expresar error porcentual de cero');s<-100*s/abs(value)};as.numeric(s)}
  aliases<-c(Th230U238ar='Th230238ar',YorkSlopeErr95='YorkSloperErr95',U238235='U238U235');if(name%in%names(aliases))name<-aliases[[name]]
  if(name=='ModelAge'&&ncol(X)==2){kind<-number('modelSystem',2);source<-unlist(original$modelageparams[[kind]]);X<-cbind(X,kind,source[2],source[3])}
  if(name=='iMedian')return(median(X[,1]))
  if(name%in%c('La147','La230','La234','La87'))return(unname(getlambda(as.numeric(sub('La','',name)))/1e6))
  if(name=='HalfLife')return(unname(log(2)/getlambda(X[1,1])*if(flag('inMyr'))1 else 1e6))
  if(name=='StudentsT')return(qt((1+number('confidence',95)/100)/2,X[1,1]))
  if(name=='Biweight')return(biweight(X[,1],number('tuning',9)))
  if(name=='WtdAv'){f<-if(identical(opt[['weightedMethod']],'lognormal'))weightedmean(X,detect.outliers=flag('reject'),random.effects=flag('externalScatter'),plot=FALSE,oerr=1) else classical_weighted(X,flag('externalScatter'),flag('reject'));f$error<-errout(f$mean[2],f$mean[1]);f$outputSigma<-outSigma;f$errorUnit<-if(flag('percentOutput'))'percent' else 'absolute';return(f)}
  if(startsWith(name,'York')){f<-york(X);mult<-if(f$p.value>=.15)2 else qt(.975,nrow(X)-2)*sqrt(f$mswd);return(unname(switch(name,YorkSlope=f$b[1],YorkInter=f$a[1],YorkSloperErr95=mult*f$b[2],YorkInterErr95=mult*f$a[2],YorkMSWD=f$mswd,YorkProb=f$p.value)))}
  if(name%in%c('Concordia','ConcordiaTW')){f<-base_utility_dispatch(name,X,opt);f$error<-errout(f$age[2],f$age[1]);f$outputSigma<-outSigma;f$errorUnit<-if(flag('percentOutput'))'percent' else 'absolute';return(f)}
  if(name=='xyWtdAv'){f<-xymean(X);s<-sqrt(diag(f$covariance));f$errors<-c(errout(s[1],f$mean[1]),errout(s[2],f$mean[2]));f$outputSigma<-outSigma;return(f)}
  if(name=='Th230AgeAndInitial')return(do.call(rbind,lapply(seq_len(nrow(X)),function(i){v<-X[i,];fun<-function(z){t<-thage(z[1],z[2]);c(t*1000,1+(z[2]-1)*exp(getlambda(234)*t))};z<-v[c(1,3)];J<-jac(fun,z);C<-matrix(c(v[2]^2,v[2]*v[4]*v[5],v[2]*v[4]*v[5],v[4]^2),2);E<-J%*%C%*%t(J);if(external)E<-E+lambda_covariance(function()fun(z),c(230,234));y<-fun(z);c(ageKa=y[1],errorKa=errout(sqrt(E[1,1]),y[1]),initial234238=y[2],errorInitial=errout(sqrt(E[2,2]),y[2]),rho=if(prod(diag(E))>0)E[1,2]/sqrt(prod(diag(E))) else 0)})))
  if(name%in%c('Age4corr','AgeEr4Corr','U234ageAndErr','AgeSingleDiscordantPt','AgePb76','AgeErPb76','ModelAge','AgeEr7Corr','AgeEr8Corr','Gaussian')){
    rows<-lapply(seq_len(nrow(X)),function(i){v<-unname(X[i,]);switch(name,
      Age4corr=age4corr(v),
      AgeEr4Corr={z<-v[c(1,3,5)];s<-v[c(2,4,6)];t<-age4corr(z);variance<-sum((jac(age4corr,z)*s)^2);if(external)variance<-variance+lambda_variance(function()age4corr(z),238);errout(sqrt(variance),t)},
      U234ageAndErr={age<-log((v[3]-1)/(v[1]-1))/getlambda(234)*1000;s<-sqrt((v[2]/(v[1]-1))^2+(v[4]/(v[3]-1))^2)/getlambda(234)*1000;if(external)s<-sqrt(s^2+lambda_variance(function()log((v[3]-1)/(v[1]-1))/getlambda(234)*1000,234));c(ageKa=age,errorKa=errout(s,age))},
      AgePb76=age76_growth(v[1],number('growthEndAge',0)),
      AgeErPb76={end<-number('growthEndAge',0);age<-age76_growth(v[1],end);variance<-(v[2]/jac(function(t)ratio76_growth(t[1],end),age))^2;if(external)variance<-variance+lambda_variance(function()age76_growth(v[1],end),c(235,238));errout(sqrt(variance),age)},
      AgeEr7Corr={z<-v[c(2,4,6)];s<-v[c(3,5,7)];variance<-sum((jac(age7corr,z)*s)^2);if(external)variance<-variance+lambda_variance(function()age7corr(z),c(235,238));errout(sqrt(variance),age7corr(z))},
      AgeEr8Corr={z<-v[c(2,4,6,8)];s<-v[c(3,5,7,9)];variance<-sum((jac(age8corr,z)*s)^2);if(external)variance<-variance+lambda_variance(function()age8corr(z),c(232,238));errout(sqrt(variance),age8corr(z))},
      AgeSingleDiscordantPt={f<-function(z)anchored_age(z,number('lowerAge',0),flag('teraWasserburg'));age<-f(v[c(1,3)]);J<-jac(f,v[c(1,3)]);C<-matrix(c(v[2]^2,v[2]*v[4]*v[5],v[2]*v[4]*v[5],v[4]^2),2);variance<-as.numeric(J%*%C%*%t(J));if(external)variance<-variance+lambda_variance(function()f(v[c(1,3)]),c(235,238));list(ageMa=age,errorMa=errout(sqrt(variance),age),lowerAnchorMa=number('lowerAge',0),outputSigma=outSigma)},
      ModelAge=model_age(v,flag('depleted'),number('decayLambda',0)),
      Gaussian=rnorm(1,v[1],v[2]))});if(length(rows)==1)rows[[1]] else rows
  }else{
    out<-base_utility_dispatch(name,X,opt)
    if(name%in%c('AlphaMS','CorrThU','Th230AgeAndInitial')){cols<-if(name=='AlphaMS')c(2,4,6) else c(2,4);for(j in cols){out[,j]<-out[,j]*outSigma;if(flag('percentOutput'))out[,j]<-100*out[,j]/abs(out[,j-1])}}
    out
  }
}

# Conf95, RobustReg1 and GetRobSlope: original rank intervals for Theil,
# bootstrap for Siegel, including the explicitly selectable vertical-pair rule.
base_robust<-robust
robust<-function(X,method='theil',trials=1000,vertical='legacy',reject=FALSE){
  if(vertical=='omit')return(base_robust(X,method,trials))
  pairs<-function(P,siegel=FALSE){n<-nrow(P);sl<-ints<-numeric();if(siegel){for(i in 1:n){s<-vapply(setdiff(1:n,i),function(j){b<-if(P[j,1]==P[i,1])0 else (P[j,2]-P[i,2])/(P[j,1]-P[i,1]);b+(0.5-runif(1))*1e-8},0.0);b<-median(s);sl<-c(sl,b);ints<-c(ints,P[i,2]-b*P[i,1]+(0.5-runif(1))*1e-8)}}else for(i in 1:(n-1))for(j in (i+1):n){b<-if(P[j,1]==P[i,1])0 else (P[j,2]-P[i,2])/(P[j,1]-P[i,1]);b<-b+(0.5-runif(1))*1e-11;sl<-c(sl,b);ints<-c(ints,P[i,2]-b*P[i,1]+(0.5-runif(1))*1e-11)};list(slopes=sl,intercepts=ints,coefficients=c(intercept=median(ints),slope=median(sl)))}
  original<-seq_len(nrow(X));fit<-pairs(X,method=='siegel');rejected<-integer()
  if(reject){res<-X[,2]-fit$coefficients[1]-fit$coefficients[2]*X[,1];scale<-1.4826*(1+5/(nrow(X)-2))*sqrt(median(res^2));if(scale>0){keep<-abs(res/scale)<2.5;rejected<-original[!keep];if(sum(keep)<3)stop('Rechazo robusto deja menos de tres puntos');X<-X[keep,,drop=FALSE];fit<-pairs(X,method=='siegel')}}
  n<-nrow(X);if(method=='theil'){m<-length(fit$slopes);if(n<5){lo<-1;hi<-n}else{star<-if(n<14)as.numeric(substr('081012141719222528',2*n-9,2*n-8)) else round(1.96*sqrt(n*(n-1)*(2*n+5)/18));lo<-max(1,round((m-star)/2));hi<-min(m,round((m+star)/2))};return(list(coefficients=fit$coefficients,lower95=c(intercept=sort(fit$intercepts)[lo],slope=sort(fit$slopes)[lo]),upper95=c(intercept=sort(fit$intercepts)[hi],slope=sort(fit$slopes)[hi]),method='Theil / Rock-Duffy rank intervals',rejectedRows=rejected,verticalPairs=vertical))}
  B<-t(replicate(trials,pairs(X[sample(n,replace=TRUE),,drop=FALSE],TRUE)$coefficients));lo<-max(1,round(.025*trials));hi<-min(trials,round(.975*trials));list(coefficients=fit$coefficients,lower95=apply(B,2,function(x)sort(x)[lo]),upper95=apply(B,2,function(x)sort(x)[hi]),method='Siegel / Ludwig bootstrap',requestedTrials=trials,successfulTrials=trials,rejectedRows=rejected,verticalPairs=vertical)
}

# Argon.bas CheckOuterTrends and SimpleWtdRegression. Step indexes here are
# local to each candidate; the source's mixed local/global indexes are corrected.
plateau<-function(X,minGas=.6,minProb=.05,minSteps=3,outer=1.8,first=0,last=0){
  n<-nrow(X);if(any(X[,1]<=0))stop('Gas por paso debe ser positivo');if(minSteps>n)stop('No hay suficientes pasos');manual<-first>0||last>0;if(manual&&(first<1||last>n||last-first+1<minSteps))stop('Rango de meseta manual inválido');fraction<-X[,1]/sum(X[,1]);mid<-cumsum(fraction)-fraction/2;best<-NULL
  starts<-if(manual)first else 1:(n-minSteps+1)
  for(i in starts)for(j in (if(manual)last else (i+minSteps-1):n)){
    idx<-i:j;gas<-sum(fraction[idx]);if(!manual&&gas<minGas)next;r<-wm(X[idx,2],X[idx,3]);if(!manual&&r$probability<minProb)next
    fit<-lm(X[idx,2]~mid[idx],weights=1/X[idx,3]^2);sl<-unname(coef(fit)[2]);se<-sqrt(solve(crossprod(cbind(1,mid[idx])/X[idx,3]))[2,2]);res<-residuals(fit);p<-pchisq(sum((res/X[idx,3])^2),length(idx)-2,lower.tail=FALSE);if(!manual&&(!is.finite(p)||p<.05||abs(sl)>2*se))next
    valid<-TRUE
    if(!manual)for(edge in c(1,length(idx))){dir<-if(edge==1)1 else -1;g<-idx[edge];delta<-X[g,2]-r$mean;if(abs(delta)>outer*X[g,3]){valid<-FALSE;break}
      if(length(idx)>8){q<-idx[edge+(0:2)*dir];w<-wm(X[q,2],X[q,3]);if(abs(w$mean-r$mean)>outer*w$sigma){valid<-FALSE;break}}
      if(length(idx)>5&&g>1&&g<n){g2<-idx[edge+dir];dx<-mid[g2]-mid[g];s<-(X[g2,2]-X[g,2])/dx;e<-outer*sqrt(X[g2,3]^2+X[g,3]^2)/abs(dx);if(abs(s)>e&&sign(s)==-sign(delta)){valid<-FALSE;break}}
    }
    if(valid&&(is.null(best)||gas>best$gasFraction))best<-c(r,list(indices=idx,gasFraction=gas,slope=sl,slopeSigma=se,manual=manual,criteria=list(minGas=minGas,minProbability=minProb,minSteps=minSteps,outerTolerance=outer)))
  };if(is.null(best))stop('Ningún intervalo cumple los criterios de meseta');best
}

# Dates.bas tick-aligned modal histogram and order-statistic confidence ranks.
youngest<-function(X,trials=10000,rank=1,bins=100){
  if(rank<1||rank>nrow(X))stop('Orden de zircon inválido');z<-sort(replicate(trials,sort(rnorm(nrow(X),X[,1],X[,2]))[rank]));span<-diff(range(z));if(span<=0)stop('Distribución simulada degenerada');tick<-10^floor(log10(span))/8;while(span/tick>12)tick<-tick*2;b<-tick/10^floor(log10(tick));if(b!=floor(b))tick<-floor(b)*10^floor(log10(tick));tick<-signif(tick,8)*5;start<-floor(min(z)/tick)*tick;end<-(floor(max(z)/tick)+1)*tick;width<-(end+tick-start)/bins;breaks<-start+(0:bins)*width;h<-hist(z,breaks=breaks,plot=FALSE,right=FALSE,include.lowest=TRUE);lo<-max(1,round(.025*trials));hi<-min(trials,round(.975*trials));list(mode=h$mids[which.max(h$counts)],median=median(z),mean=mean(z),lower95=z[lo],upper95=z[hi],rank=rank,trials=trials,bins=bins,binWidth=width,histogram=list(breaks=h$breaks,counts=h$counts),algorithm='Dates.bas tick histogram and ordered confidence ranks')
}

base_stratigraphy<-stratigraphy
stratigraphy<-function(X,trials=5000,useries=FALSE,sampler='rejection'){
  if(useries)return(base_stratigraphy(X,trials,TRUE))
  n<-nrow(X)
  if(sampler=='rejection'){draw<-matrix(NA,trials,n);accepted<-attempts<-0;limit<-max(100000,trials*1000);while(accepted<trials&&attempts<limit){attempts<-attempts+1;z<-rnorm(n,X[,1],X[,2]);if(all(z>=0)&&all(diff(z)>=0)){accepted<-accepted+1;draw[accepted,]<-z}};if(accepted<trials)stop('No se obtuvieron suficientes muestras independientes: revisa el orden o selecciona Gibbs con diagnóstico');algorithm<-'Independent ordered-normal rejection';diagnostics<-list(independent=TRUE,effectiveSamples=rep(trials,n),acceptance=trials/attempts)}else{
    return(gibbs_stratigraphy(X,trials))
  }
  list(median=apply(draw,2,median),mean=colMeans(draw),lower95=apply(draw,2,quantile,.025),upper95=apply(draw,2,quantile,.975),intervals=if(n>1)apply(draw[,-1,drop=FALSE]-draw[,-n,drop=FALSE],2,quantile,c(.025,.5,.975)) else NULL,trials=trials,attempts=attempts,algorithm=algorithm,diagnostics=diagnostics)
}

gibbs_stratigraphy<-function(X,trials){
  n<-nrow(X);lengthChain<-max(100,ceiling(trials/4));burn<-2000
  chains<-lapply(1:4,function(k){current<-cummax(pmax(0,X[,1]+(k-2.5)*X[,2]));draw<-matrix(0,lengthChain,n);for(step in seq_len(burn+lengthChain)){for(i in 1:n){lo<-if(i==1)0 else current[i-1];hi<-if(i==n)Inf else current[i+1];a<-pnorm(lo,X[i,1],X[i,2]);b<-pnorm(hi,X[i,1],X[i,2]);if(b-a<1e-15)stop('Orden extremo: el intervalo truncado no puede resolverse con precisión suficiente');current[i]<-qnorm(runif(1,a,b),X[i,1],X[i,2])};if(step>burn)draw[step-burn,]<-current};draw})
  rhat<-ess<-numeric(n)
  for(i in 1:n){M<-sapply(chains,function(c)c[,i]);W<-mean(apply(M,2,var));B<-lengthChain*var(colMeans(M));rhat[i]<-if(W>0)sqrt(((lengthChain-1)/lengthChain*W+B/lengthChain)/W) else 1;rho<-rowMeans(sapply(1:4,function(k)as.numeric(acf(M[,k],lag.max=min(100,lengthChain%/%2),plot=FALSE)$acf)[-1]));pairs<-rho[seq(1,length(rho)-1,2)]+rho[seq(2,length(rho),2)];positive<-which(pairs<=0);if(length(positive))pairs<-if(positive[1]>1)pairs[1:(positive[1]-1)] else numeric();ess[i]<-min(4*lengthChain,4*lengthChain/max(1,1+2*sum(pairs)))}
  if(any(rhat>1.05)||any(ess<min(200,max(50,trials*.1))))stop(sprintf('Gibbs no supera diagnóstico: Rhat máximo %.3f, ESS mínimo %.1f; aumenta ensayos o usa rechazo independiente',max(rhat),min(ess)))
  draw<-do.call(rbind,chains);list(median=apply(draw,2,median),mean=colMeans(draw),lower95=apply(draw,2,quantile,.025),upper95=apply(draw,2,quantile,.975),intervals=if(n>1)apply(draw[,-1,drop=FALSE]-draw[,-n,drop=FALSE],2,quantile,c(.025,.5,.975)) else NULL,requestedTrials=trials,trials=nrow(draw),algorithm='Ordered truncated-normal Gibbs',diagnostics=list(chains=4,burnInPerChain=burn,rhat=rhat,effectiveSamples=ess,passed=TRUE))
}

base_legacy_dispatch<-legacy_dispatch
legacy_dispatch<-function(method,X,opt){number<-function(k,d)if(is.null(opt[[k]]))d else as.numeric(opt[[k]]);switch(method,
  plateau=plateau(X,number('minGas',.6),number('minProbability',.05),number('minSteps',3),number('outerTolerance',1.8),number('forcedFirst',0),number('forcedLast',0)),
  theil=robust(X,'theil',number('trials',1000),if(is.null(opt[['verticalPairs']]))'legacy' else opt[['verticalPairs']],identical(opt[['reject']],'true')),
  siegel=robust(X,'siegel',number('trials',1000),if(is.null(opt[['verticalPairs']]))'legacy' else opt[['verticalPairs']],identical(opt[['reject']],'true')),
  youngest=youngest(X,number('trials',10000),number('rank',1),number('bins',100)),
  strata=stratigraphy(X,number('trials',5000),FALSE,if(is.null(opt[['sampler']]))'rejection' else opt[['sampler']]),
  residuals={f<-york(X);res<-X[,3]-f$a[1]-f$b[1]*X[,1];variance<-X[,4]^2+f$b[1]^2*X[,2]^2-2*f$b[1]*X[,5]*X[,2]*X[,4];list(fit=f,rows=seq_len(nrow(X)),residualY=unname(res),standardizedResidual=unname(res/sqrt(variance)))},
  pb208206={if(identical(opt[['format']],'2'))X<-t(apply(X,1,function(v){x<-v[1];y<-v[3];J<-matrix(c(0,1/y,-1/y^2,-x/y^2),2);C<-matrix(c(v[2]^2,v[2]*v[4]*v[5],v[2]*v[4]*v[5],v[4]^2),2);E<-J%*%C%*%t(J);c(1/y,sqrt(E[1,1]),x/y,sqrt(E[2,2]),E[1,2]/sqrt(E[1,1]*E[2,2]))}));f<-isochron(X,model=number('model',1),plot=FALSE);c(f,list(transformedData=X))},
  base_legacy_dispatch(method,X,opt))}

base_advanced_dispatch<-advanced_dispatch
advanced_dispatch<-function(method,X,opt){
  if(method%in%c('mcRegression','mcConcordia'))return(mc_fit_constants(X,as.numeric(opt[['trials']]),method=='mcConcordia',identical(opt[['external']],'true')))
  if(method=='planeConcordia'&&identical(opt[['external']],'true')){f<-plane_concordia(X);b<-unname(f$parameters);solveRoot<-function(t){fun<-function(age)b[1]+b[2]/expm1(getlambda(238)*age)+b[3]*expm1(getlambda(235)*age)/expm1(getlambda(238)*age)/IsoplotR:::iratio('U238U235')[1];uniroot(fun,c(t-max(1,abs(t)*.01),t+max(1,abs(t)*.01)),tol=1e-9)$root};variance<-vapply(f$interceptsMa,function(t)lambda_variance(function()solveRoot(t),c(235,238)),0.0);f$sigmaAnalyticalMa<-f$sigmaMa;f$sigmaMa<-sqrt(f$sigmaMa^2+variance);f$constantErrorsIncluded<-TRUE;return(f)}
  if(method%in%c('iso238','iso235')){inverse<-identical(opt[['format']],'2');if(inverse){X<-t(apply(X,1,function(v){x<-v[1];y<-v[3];J<-matrix(c(-y/x^2,-1/x^2,1/x,0),2);C<-matrix(c(v[2]^2,v[2]*v[4]*v[5],v[2]*v[4]*v[5],v[4]^2),2);E<-J%*%C%*%t(J);c(y/x,sqrt(E[1,1]),1/x,sqrt(E[2,2]),E[1,2]/sqrt(E[1,1]*E[2,2]))}))};model<-if(is.null(opt[['model']]))1 else as.numeric(opt[['model']]);f<-isochron(X,model=model,plot=FALSE);mass<-if(method=='iso238')238 else 235;t<-unname(log1p(f$b[1])/getlambda(mass));s<-unname(f$b[2]/((1+f$b[1])*getlambda(mass)));if(identical(opt[['external']],'true'))s<-sqrt(s^2+lambda_variance(function()log1p(f$b[1])/getlambda(mass),mass));f$ageMa<-t;f$sigmaMa<-s;f$model<-model;f$inverseInput<-inverse;return(f)}
  base_advanced_dispatch(method,X,opt)
}

lambda_covariance<-function(fun,masses){
  out<-matrix(0,length(fun()),length(fun()));for(mass in masses){name<-c('238'='U238','235'='U235','234'='U234','230'='Th230')[[as.character(mass)]];v<-IsoplotR:::lambda(name);if(v[2]==0)next;h<-max(v[1]*1e-5,1e-12);settings('lambda',name,x=v[1]+h,e=v[2]);a<-fun();settings('lambda',name,x=v[1]-h,e=v[2]);b<-fun();settings('lambda',name,x=v[1],e=v[2]);g<-(a-b)/(2*h)*v[2];out<-out+tcrossprod(g)};out
}
mc_fit_constants<-function(X,trials=1000,concordia=FALSE,external=FALSE){
  if(!concordia||!external)return(mc_fit(X,trials,concordia));fit<-york(X);if(fit$p.value<.15)stop('Monte Carlo requiere p >= 0.15');l5<-IsoplotR:::lambda('U235');l8<-IsoplotR:::lambda('U238');on.exit({settings('lambda','U235',x=l5[1],e=l5[2]);settings('lambda','U238',x=l8[1],e=l8[2])});nominal<-concordia_roots(fit$b[1],fit$a[1]);out<-list();failed<-0
  for(i in 1:trials){s5<-rnorm(1,l5[1],l5[2]);s8<-rnorm(1,l8[1],l8[2]);if(min(s5,s8)<=0){failed<-failed+1;next};settings('lambda','U235',x=s5,e=l5[2]);settings('lambda','U238',x=s8,e=l8[2]);N<-matrix(rnorm(2*nrow(X)),ncol=2);Y<-X;Y[,1]<-X[,1]+X[,2]*N[,1];Y[,3]<-X[,3]+X[,4]*(X[,5]*N[,1]+sqrt(1-X[,5]^2)*N[,2]);roots<-tryCatch({f<-york(Y);concordia_roots(f$b[1],f$a[1])},error=function(e)numeric());if(length(roots)!=2){failed<-failed+1;next};out[[length(out)+1]]<-roots}
  if(length(out)<.95*trials)stop('Más del 5% de las simulaciones no tienen solución válida');M<-do.call(rbind,out);colnames(M)<-c('lowerInterceptMa','upperInterceptMa');list(nominal=nominal,median=apply(M,2,median),lower95=apply(M,2,quantile,.025),upper95=apply(M,2,quantile,.975),covariance=cov(M),requestedTrials=trials,successfulTrials=nrow(M),failedTrials=failed,constantErrorsIncluded=TRUE)
}

# Means.bas WtdExtFunc: normal additive maximum-likelihood external variance,
# as distinct from the modern lognormal random-effects estimator.
classical_weighted<-function(X,external=FALSE,reject=FALSE){
  valid<-rep(TRUE,nrow(X));pass<-0
  repeat{pass<-pass+1;Y<-X[valid,,drop=FALSE];n<-nrow(Y);f<-wm(Y[,1],Y[,2]);mu<-f$mean;s<-f$sigma;tau2<-0
    if(external&&f$probability<.15&&f$mswd>1){score<-function(v){w<-1/(Y[,2]^2+v);m<-sum(w*Y[,1])/sum(w);sum((w*(Y[,1]-m))^2)-sum(w)};if(score(0)>0){hi<-max(var(Y[,1]),max(Y[,2]^2),1e-15);for(k in 1:100){if(score(hi)<0)break;hi<-hi*2};if(score(hi)>=0)stop('No se pudo acotar la varianza externa');tau2<-uniroot(score,c(0,hi),tol=max(hi*1e-12,1e-16))$root;w<-1/(Y[,2]^2+tau2);mu<-sum(w*Y[,1])/sum(w);s<-1/sqrt(sum(w))}}
    confidence95<-if(tau2>0)qt(.975,2*n-2)*s else s*if(f$probability>=.3)1.96 else qt(.975,n-1)*sqrt(f$mswd)
    confidence68<-if(tau2>0)qt((1+.6826)/2,2*n-2)*s else s*if(f$probability>=.3).9998 else qt((1+.6826)/2,n-1)*sqrt(f$mswd)
    removed<-FALSE;if(reject&&f$probability<.15&&pass<=20){for(i in which(valid)){if(sum(valid)<=.85*nrow(X)||sum(valid)<=2)break;pointError<-2*sqrt(X[i,2]^2+tau2);tolerance<-(1+(pass-1)/4)*sqrt(pointError^2+(2*confidence68)^2);if(abs(X[i,1]-mu)>tolerance){valid[i]<-FALSE;removed<-TRUE}}};if(!removed)break
  }
  list(valid=valid,mean=c('t'=unname(mu),'s[t]'=unname(s)),mswd=f$mswd,p.value=f$probability,df=n-1,internalMean=f$mean,internalSigma=f$sigma,externalSigma=sqrt(tau2),confidence95=confidence95,confidence68=confidence68,random.effects=tau2>0,method='Ludwig normal additive external variance',passes=pass)
}
plot_classical_weighted<-function(X,f){
  lim<-range(X[,1]-2*X[,2],X[,1]+2*X[,2],f$mean[1]+c(-1,1)*f$confidence95);plot(seq_len(nrow(X)),X[,1],type='n',ylim=lim,xlab='Medición',ylab='Valor',main=sprintf('Media = %.7g ± %.3g (95%%)',f$mean[1],f$confidence95),sub=sprintf('MSWD = %.3g; p = %.3g',f$mswd,f$p.value));rect(0,f$mean[1]-f$confidence95,nrow(X)+1,f$mean[1]+f$confidence95,col='#26869B20',border=NA);for(i in 1:nrow(X))rect(i-.3,X[i,1]-2*X[i,2],i+.3,X[i,1]+2*X[i,2],col=if(f$valid[i])'#2C879B80' else '#CD765780',border=if(f$valid[i])'#236B80' else '#A34C3D');abline(h=f$mean[1],col='#174B61',lwd=2)
}

base_legacy_plot<-legacy_plot
legacy_plot<-function(result,X,method){
 if(method=='legacy-residuals'){plot(X[,1],result$standardizedResidual,pch=19,col='#237C91',xlab='X',ylab='Residuo estandarizado',main='Residuos de regresión');abline(h=0,col='#173C50');abline(h=c(-2,2),lty=2,col='#B77D54');return(invisible(NULL))}
 if(method=='legacy-pb208206'){Y<-matrix(unlist(result$transformedData),ncol=5);if(is.matrix(result$transformedData))Y<-result$transformedData;plot(Y[,1],Y[,3],xlab='206Pb/204Pb',ylab='208Pb/204Pb',pch=19,col='#237C91',main='Regresión 208Pb–206Pb');abline(a=result$a[1],b=result$b[1],col='#174B61');if(identical(opt[['pbGrowth']],'true')){t<-seq(0,pbparams[6],length.out=300);lines(vapply(t,function(a)single_stage(a,0),0.0),vapply(t,function(a)single_stage(a,2),0.0),col='#BD8053',lwd=2)};return(invisible(NULL))}
 base_legacy_plot(result,X,method)
}
