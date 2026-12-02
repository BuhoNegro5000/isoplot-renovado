# ISOPLOT desktop engine. Numerical backend: IsoplotR 7.2 (GPL-3).
# Requests contain numeric CSV and a restricted TSV option dictionary; no user code is evaluated.
# Plot labels use readable precision; json_encode below always emits 17 digits.
options(warn=1,digits=7)
suppressPackageStartupMessages(library(IsoplotR))
settings(reset=TRUE)
args <- if(exists('.isoplot_args',inherits=TRUE)) get('.isoplot_args',inherits=TRUE) else commandArgs(trailingOnly=TRUE)
job <- normalizePath(args[1],mustWork=TRUE)
raw <- read.delim(file.path(job,'options.tsv'),header=FALSE,sep='\t',quote='',colClasses='character',check.names=FALSE)
opt <- as.list(setNames(raw[[2]],raw[[1]]))
num <- function(key,default=0) if(is.null(opt[[key]])) default else as.numeric(opt[[key]])
flag <- function(key,default=FALSE) if(is.null(opt[[key]])) default else identical(opt[[key]],'true')
text <- function(key,default='') if(is.null(opt[[key]])) default else opt[[key]]
original<-IsoplotR:::fromJSON(file=file.path(dirname(normalizePath(args[2],mustWork=TRUE)),'original-constants.json'))
if(text('constantProfile','original-3.75')=='original-3.75'){
  isotopes<-c('40'='K40','87'='Rb87','147'='Sm147','176'='Lu176','187'='Re187','230'='Th230','234'='U234','231'='Pa231','232'='Th232','235'='U235','238'='U238')
  for(mass in names(isotopes)){v<-unlist(original[[paste0('lambda',mass)]])[1]*if(mass%in%c('230','234','231'))1000 else 1e6;e<-unlist(original[[paste0('lambda',mass,'perr')]]);s<-if(length(e))e[1]/200*v else 0;settings('lambda',isotopes[[mass]],x=v,e=s)}
  settings('iratio','U238U235',x=unlist(original$uratio)[1],e=0)
}
pbparams<-unlist(original$staceykramers)
pbparams<-vapply(seq_along(pbparams),function(i)num(c('pbInitial206204','pbInitial207204','pbInitial208204','pbMu','pbThU','pbStartAge')[i],pbparams[i]),0.0)
if(file.exists(file.path(job,'constants.tsv'))){custom<-read.delim(file.path(job,'constants.tsv'),header=FALSE);for(i in seq_len(nrow(custom))){factor<-if(custom[i,1]%in%c('Th230','U234','Pa231'))1000 else 1e6;settings('lambda',as.character(custom[i,1]),as.numeric(custom[i,2])*factor,as.numeric(custom[i,3])*factor)}}
set.seed(num('seed',1729))
X <- as.matrix(read.csv(file.path(job,'data.csv'),header=FALSE,check.names=FALSE))
storage.mode(X)<-'double'
if(ncol(X)==5)colnames(X)<-c('X','sX','Y','sY','rXY')
if(ncol(X)==9)colnames(X)<-c('X','sX','Y','sY','Z','sZ','rXY','rXZ','rYZ')
if(any(!is.finite(X)))stop('La entrada contiene datos no finitos')
if(flag('swapXY'))X<-X[,c(3,4,1,2,5),drop=FALSE]
source(file.path(dirname(normalizePath(args[2],mustWork=TRUE)),'legacy.R'),local=TRUE)
source(file.path(dirname(normalizePath(args[2],mustWork=TRUE)),'utilities.R'),local=TRUE)
source(file.path(dirname(normalizePath(args[2],mustWork=TRUE)),'advanced.R'),local=TRUE)
source(file.path(dirname(normalizePath(args[2],mustWork=TRUE)),'variants.R'),local=TRUE)
if(text('method')=='legacy-utility'&&nzchar(text('errorColumns'))){columns<-as.integer(strsplit(text('errorColumns'),',',fixed=TRUE)[[1]]);for(j in columns){X[,j]<-X[,j]/num('inputSigma',1);if(flag('percentInput'))X[,j]<-X[,j]*abs(X[,j-1])/100}}

# Preserve matrix axes and full precision in machine-readable results.
clean <- function(x){
  if(is.null(x))return(NULL)
  if(!is.null(names(x))&&anyDuplicated(names(x)))return(list(names=unname(names(x)),values=lapply(unname(as.list(x)),clean)))
  if(is.matrix(x)||is.array(x))return(list(dim=dim(x),dimnames=dimnames(x),values=lapply(seq_len(nrow(x)),function(i)unname(x[i,,drop=TRUE]))))
  if(is.data.frame(x))return(lapply(x,clean))
  if(is.list(x))return(lapply(x,clean))
  if(is.factor(x)||is.expression(x)||is.language(x))return(as.character(x))
  if(is.numeric(x)){x[!is.finite(x)]<-NA_real_;return(x)}
  if(is.atomic(x))return(x)
  as.character(x)
}
render <- function(code){
  grDevices::svg(file.path(job,'plot.svg'),width=10,height=7,pointsize=12)
  on.exit(grDevices::dev.off(),add=TRUE)
  force(code)
}
warnings <- character()
out <- tryCatch(withCallingHandlers({
  method<-text('method');system<-text('system','other');format<-num('format',1);model<-num('model',1);external<-flag('external');ierr<-num('ierr',1)
  if(startsWith(method,'legacy-')){
    key<-substring(method,8)
    result<-if(key%in%c('iso238','iso235','planeConcordia','plateauchron','growth','mcRegression','mcConcordia','curve'))advanced_dispatch(key,X,opt) else legacy_dispatch(key,X,opt)
    render(legacy_plot(result,X,method))
  }else{
    d<-NULL
    if(system!='matrix'){
      input<-X
      if(system=='Ar-Ar')input<-rbind(rep(0,ncol(X)),c(num('J',.001),num('sigmaJ',0),rep(0,ncol(X)-2)),rep(0,ncol(X)),X)
      d<-read.data(input,method=system,format=format,ierr=ierr,sister=num('caSister',42))
      if(system=='Ar-Ar')d$J<-c(num('J',.001),num('sigmaJ',0))
    }
    result<-switch(method,
      concordia=render(concordia(d,type=num('plotType',1),show.age=1,exterr=external,oerr=3)),
      discordia=render(isochron(d,type=num('plotType',1),model=model,exterr=external,oerr=3)),
      isochron=render({fit<-if(system=='K-Ca')isochron(d,model=model,exterr=external,inverse=flag('inverse',TRUE),bratio=num('betaElectronRatio',8.523809523809524)/(1+num('betaElectronRatio',8.523809523809524)),oerr=3) else if(system%in%c('U-Pb','Th-U'))isochron(d,model=model,exterr=external,oerr=3) else isochron(d,model=model,exterr=external,inverse=flag('inverse',TRUE),oerr=3);if(system=='Pb-Pb'&&flag('pbGrowth')){ages<-seq(0,pbparams[6],length.out=300);xx<-vapply(ages,function(t)single_stage(t,0),0.0);yy<-vapply(ages,function(t)single_stage(t,1),0.0);if(flag('inverse',TRUE))lines(1/xx,yy/xx,col='#BD8053',lwd=2) else lines(xx,yy,col='#BD8053',lwd=2)};fit}),
      evolution=render(evolution(d,isochron=flag('fit',TRUE),model=model,exterr=external,oerr=3)),
      ages=age(d,exterr=external,oerr=1,sigdig=NA),
      regression=render(isochron(X,model=model,oerr=3)),
      line3d={r<-IsoplotR:::regression(X,model=model,type='titterington');render(pairs(X[,c(1,3,5),drop=FALSE],main='Regresión 3D'));r},
      weighted=render({if(text('weightedMethod','classic')=='classic'){f<-classical_weighted(X,flag('externalScatter'),flag('reject'));plot_classical_weighted(X,f);f}else weightedmean(X,random.effects=flag('externalScatter'),detect.outliers=flag('reject'),oerr=3,rect.col=c('#2C879CB0','#D08C6AB0'),outlier.col='#DE6C54A0')}),
      spectrum=render(agespectrum(X,plateau=TRUE,random.effects=flag('externalScatter'),show.colourbar=FALSE,oerr=3)),
      ararspectrum=render(agespectrum(d,plateau=TRUE,i2i=flag('i2i'),exterr=external,show.colourbar=FALSE,oerr=3)),
      density={xx<-seq(min(X[,1]-5*X[,2]),max(X[,1]+5*X[,2]),length.out=1000);yy<-rowMeans(vapply(seq_len(nrow(X)),function(i)if(flag('cumulative'))pnorm(xx,X[i,1],X[i,2]) else dnorm(xx,X[i,1],X[i,2]),numeric(1000)));render({if(flag('cumulative'))plot(xx,yy,type='l',col='#12677b',xlab='Valor',ylab='Probabilidad acumulada',main='Distribución acumulada') else {hist(X[,1],freq=FALSE,col='gray90',border='white',main='Densidad gaussiana e histograma',xlab='Valor');lines(xx,yy,col='#12677b',lwd=2)}});list(grid=xx,density=yy,cumulative=flag('cumulative'))},
      probability={render(qqnorm(X[,1],main='Probabilidad normal linealizada'));qqnorm(X[,1],plot.it=FALSE)},
      mixtures=render({fit<-peakfit(X,k=num('components',2),log=FALSE,oerr=3);hist(X[,1],freq=FALSE,col='gray90',main='Mezclas de edades',xlab='Edad');fit}),
      stop('Método desconocido')
    )
    if(method=='ages')render(plot(seq_len(nrow(result)),result[,1],xlab='Medición',ylab='Edad',main='Edades individuales'))
  }
  if(is.numeric(result)&&length(result)==1&&!is.finite(result))stop('El resultado no es finito: revisa el dominio de entrada')
  list(ok=TRUE,integrationVersion=text('integrationVersion'),result=clean(result),originalSettings=clean(original),leadGrowthParameters=clean(setNames(pbparams,c('initial206204','initial207204','initial208204','mu','ThU','initialAgeMa'))),uncertainty=list(inputSigma=num('inputSigma',1),percentInput=flag('percentInput'),outputSigma=num('outputSigma',1),percentOutput=flag('percentOutput')),settings=clean(IsoplotR:::fromJSON(settings())),constantProfile=text('constantProfile','original-3.75'),backend=list(name='IsoplotR',version=as.character(packageVersion('IsoplotR')),R=R.version.string),seed=num('seed',1729),warnings=warnings)
},warning=function(w){warnings<<-c(warnings,conditionMessage(w));invokeRestart('muffleWarning')}),error=function(e)list(ok=FALSE,error=conditionMessage(e),warnings=warnings))
out$warnings<-warnings
json_string<-function(s){codes<-utf8ToInt(enc2utf8(s));paste0('"',paste0(vapply(codes,function(i){if(i==34)'\\"' else if(i==92)'\\\\' else if(i<32)sprintf('\\u%04x',i) else intToUtf8(i)},''),collapse=''),'"')}
json_encode<-function(x){
  if(is.null(x))return('null')
  if(is.list(x)||!is.null(names(x))){named<-!is.null(names(x));values<-vapply(seq_along(x),function(i)paste0(if(named)paste0(json_string(names(x)[i]),':') else '',json_encode(x[[i]])),'');return(paste0(if(named)'{' else '[',paste0(values,collapse=','),if(named)'}' else ']'))}
  if(length(x)!=1)return(paste0('[',paste0(vapply(seq_along(x),function(i)json_encode(x[i]),''),collapse=','),']'))
  if(is.na(x))return('null')
  if(is.logical(x))return(if(x)'true' else 'false')
  if(is.numeric(x))return(if(is.finite(x))sprintf('%.17g',x) else 'null')
  json_string(as.character(x))
}
writeLines(json_encode(clean(out)),file.path(job,'result.json'),useBytes=TRUE)
