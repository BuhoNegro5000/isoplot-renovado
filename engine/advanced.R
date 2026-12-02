# Additional classical analyses. All intervals and failure counts are explicit.
concordia_roots<-function(b,a){
  fun<-function(t)expm1(getlambda(238)*t)-b*expm1(getlambda(235)*t)-a
  grid<-seq(-1000,4600,length.out=1121);v<-vapply(grid,fun,0.0);idx<-which(v[-length(v)]*v[-1]<=0);roots<-vapply(idx,function(i)uniroot(fun,c(grid[i],grid[i+1]),tol=1e-9)$root,0.0);sort(unique(round(roots,7)))
}
mc_fit<-function(X,trials=1000,concordia=FALSE){
  fit<-york(X);if(fit$p.value<.15)stop('Monte Carlo analítico no es apropiado para datos con exceso de dispersión (p < 0.15)')
  results<-list();failed<-0
  for(k in 1:trials){N<-matrix(rnorm(2*nrow(X)),ncol=2);Y<-X;Y[,1]<-X[,1]+X[,2]*N[,1];Y[,3]<-X[,3]+X[,4]*(X[,5]*N[,1]+sqrt(1-X[,5]^2)*N[,2]);r<-tryCatch(york(Y),error=function(e)NULL);if(is.null(r)){failed<-failed+1;next};if(concordia){roots<-concordia_roots(r$b[1],r$a[1]);if(length(roots)!=2){failed<-failed+1;next};results[[length(results)+1]]<-roots}else results[[length(results)+1]]<-c(r$a[1],r$b[1])}
  if(length(results)<.95*trials)stop('Más del 5% de las simulaciones no tienen una solución válida; no se publican límites condicionados')
  M<-do.call(rbind,results);colnames(M)<-if(concordia)c('lowerInterceptMa','upperInterceptMa') else c('intercept','slope')
  list(nominal=if(concordia)concordia_roots(fit$b[1],fit$a[1]) else c(intercept=fit$a[1],slope=fit$b[1]),median=apply(M,2,median),lower95=apply(M,2,quantile,.025),upper95=apply(M,2,quantile,.975),covariance=cov(M),requestedTrials=trials,successfulTrials=nrow(M),failedTrials=failed,constantErrorsIncluded=FALSE)
}
plane_concordia<-function(X){
  fit<-plane_fit(X);b<-unname(fit$parameters);fun<-function(t){r8<-expm1(getlambda(238)*t);r5<-expm1(getlambda(235)*t);b[1]+b[2]/r8+b[3]*r5/r8/IsoplotR:::iratio('U238U235')[1]}
  grid<-seq(-1000,4600,length.out=5601);grid<-grid[grid!=0];v<-vapply(grid,fun,0.0);idx<-which(v[-length(v)]*v[-1]<=0);roots<-vapply(idx,function(i)tryCatch(uniroot(fun,c(grid[i],grid[i+1]),tol=1e-9)$root,error=function(e)NA_real_),0.0);roots<-roots[is.finite(roots)];roots<-roots[abs(vapply(roots,fun,0.0))<1e-6]
  errors<-vapply(roots,function(t){h<-max(abs(t)*1e-5,1e-4);derivative<-(fun(t+h)-fun(t-h))/(2*h);r8<-expm1(getlambda(238)*t);r5<-expm1(getlambda(235)*t);J<--c(1,1/r8,r5/r8/IsoplotR:::iratio('U238U235')[1])/derivative;sqrt(as.numeric(t(J)%*%fit$covariance%*%J))},0.0)
  c(fit,list(interceptsMa=roots,sigmaMa=errors,constantErrorsIncluded=FALSE))
}
plateauchron<-function(X,J,sJ=0,minGas=.6,minProbability=.05){
  n<-nrow(X);best<-NULL;gas<-X[,1];if(any(gas<=0))stop('Gas por paso debe ser positivo')
  for(i in 1:(n-2))for(j in (i+2):n){indices<-i:j;fraction<-sum(gas[indices])/sum(gas);if(fraction<minGas)next;R<-X[indices,2:6,drop=FALSE];fit<-tryCatch(york(R),error=function(e)NULL);if(is.null(fit)||fit$p.value<minProbability)next;a<-fit$a[1];D<-(R[,3]-a)/R[,1];if(any(1+J*D<=0))next;varD<-(D^2*R[,2]^2+R[,4]^2-2*D*R[,5]*R[,2]*R[,4])/R[,1]^2;ages<-log1p(J*D)/getlambda(40);sigmas<-J/(getlambda(40)*(1+J*D))*sqrt(varD);shape<-tryCatch(plateau(cbind(gas[indices],ages,sigmas),.9999999999,0),error=function(e)NULL);if(is.null(shape))next
    age<-log1p(J*fit$b[1])/getlambda(40);sigma<-sqrt((J*fit$b[2]/(getlambda(40)*(1+J*fit$b[1])))^2+(fit$b[1]*sJ/(getlambda(40)*(1+J*fit$b[1])))^2)
    if(is.null(best)||fraction>best$gasFraction)best<-list(indices=indices,gasFraction=fraction,ageMa=unname(age),sigmaMa=unname(sigma),initialAr40Ar36=unname(a),sigmaInitial=unname(fit$a[2]),mswd=fit$mswd,probability=fit$p.value,stepAgesMa=unname(ages),stepSigmaMa=unname(sigmas),fit=fit)
  };if(is.null(best))stop('No hay un intervalo que satisfaga los criterios PlateauChron');best
}
safe_curve<-function(expression,t){
  expression<-parse(text=expression,keep.source=FALSE);if(length(expression)!=1)stop('Solo se permite una expresión')
  functions<-c('+','-','*','/','^','(','sin','cos','tan','asin','acos','atan','exp','log','log10','sqrt','abs','sinh','cosh','tanh','pmin','pmax')
  validate<-function(node){if(is.numeric(node))return(TRUE);if(is.symbol(node)){if(!as.character(node)%in%c('t','x','pi'))stop('Símbolo no permitido');return(TRUE)};if(is.call(node)){if(!as.character(node[[1]])%in%functions)stop('Función no permitida');for(arg in as.list(node)[-1])validate(arg);return(TRUE)};stop('Expresión no permitida')}
  validate(expression[[1]]);env<-new.env(parent=emptyenv());for(name in functions)assign(name,get(name,baseenv()),env);env$t<-env$x<-t;env$pi<-pi;value<-eval(expression[[1]],env);if(length(value)==1)value<-rep(value,length(t));if(length(value)!=length(t)||any(!is.finite(value)))stop('La curva no es finita en el intervalo');value
}
advanced_dispatch<-function(method,X,opt){
  number<-function(k,d)if(is.null(opt[[k]]))d else as.numeric(opt[[k]])
  switch(method,
    iso238={f<-isochron(X,plot=FALSE);c(f,list(ageMa=unname(log1p(f$b[1])/getlambda(238)),sigmaMa=unname(f$b[2]/((1+f$b[1])*getlambda(238)))))},
    iso235={f<-isochron(X,plot=FALSE);c(f,list(ageMa=unname(log1p(f$b[1])/getlambda(235)),sigmaMa=unname(f$b[2]/((1+f$b[1])*getlambda(235)))))},
    planeConcordia=plane_concordia(X),
    plateauchron=plateauchron(X,number('J',.001),number('sigmaJ',0),number('minGas',.6),number('minProbability',.05)),
    growth={ages<-sort(unique(c(X[,1],seq(0,pbparams[6],length.out=300))));cbind(ageMa=ages,Pb206Pb204=vapply(ages,function(t)single_stage(t,0),0.0),Pb207Pb204=vapply(ages,function(t)single_stage(t,1),0.0),Pb208Pb204=vapply(ages,function(t)single_stage(t,2),0.0))},
    mcRegression=mc_fit(X,number('trials',1000),FALSE),mcConcordia=mc_fit(X,number('trials',1000),TRUE),
    curve={a<-number('minT',0);b<-number('maxT',2);if(b<=a)stop('t final debe ser mayor que t inicial');t<-seq(a,b,length.out=1000);cbind(t=t,x=safe_curve(opt[['expressionX']],t),y=safe_curve(opt[['expressionY']],t))},
    stop('Método avanzado desconocido'))
}
