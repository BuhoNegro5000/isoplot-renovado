const {_electron:electron,expect}=require('@playwright/test');
const fs=require('node:fs/promises'),path=require('node:path');
async function run(){
  const root=path.resolve(__dirname,'..');await fs.mkdir(path.join(root,'test-results'),{recursive:true});const downloads=await fs.mkdtemp(path.join(root,'test-results','downloads-'));
  const env={...process.env,ISOPLOT_TEST:'1',ISOPLOT_TEST_DOWNLOADS:downloads,ISOPLOT_TEST_USER_DATA:path.join(root,'test-results','userdata-'+Date.now())};delete env.ELECTRON_RUN_AS_NODE;
  const launch={args:process.env.ISOPLOT_EXECUTABLE?[]:[root],env,...(process.env.ISOPLOT_EXECUTABLE?{executablePath:process.env.ISOPLOT_EXECUTABLE}:{})};
  let app=await electron.launch(launch);const page=await app.firstWindow();const errors=[];page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await expect(page.getByRole('heading',{name:'Isoplot Modernizado'})).toBeVisible();
    await page.getByPlaceholder('Nombre del proyecto...').fill('Prueba sin conexión');
    await page.getByRole('button',{name:'Crear Proyecto'}).click();
    await page.getByRole('link',{name:'Abrir',exact:true}).click();
    await page.getByPlaceholder('Nombre del dataset...').fill('Ensayo Rb-Sr');
    await page.getByRole('combobox').first().click();await page.getByRole('option',{name:'Rb-Sr',exact:true}).click();
    await page.getByRole('button',{name:'Importar Excel / CSV'}).click();
    await page.getByLabel('Archivo de datos').setInputFiles(path.join(root,'tests/fixtures/synthetic.csv'));
    await page.getByLabel('Columna rho').selectOption('4');
    await page.getByRole('button',{name:'Validar e importar datos'}).click();
    await page.getByRole('tab',{name:'Isocronas',exact:true}).click();
    await page.getByText('Detalle numérico y trazabilidad',{exact:true}).click();
    await expect(page.getByTestId('scientific-result')).toContainText('"slope": 2');
    await page.getByRole('button',{name:'Guardar y exportar resultado trazable'}).click();
    await expect(page.getByRole('status')).toContainText('Resultado guardado');
    await page.getByRole('button',{name:'Guardar proyecto',exact:true}).click();
    await expect(page.getByRole('status').first()).toContainText('Proyecto exportado');
    await page.getByRole('button',{name:'Exportar Excel',exact:true}).click();
    await page.getByRole('button',{name:'Exportar SVG',exact:true}).click();
    await page.getByText('Detalle numérico y trazabilidad',{exact:true}).click();await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:path.join(root,'test-results','desktop.png'),fullPage:true});
    await page.getByRole('tab',{name:'Métodos',exact:true}).click();
    await page.getByLabel('Buscar método').fill('TuffZirc');await expect(page.getByRole('cell',{name:'TuffZirc',exact:true})).toBeVisible();
    await page.getByRole('tab',{name:'Laboratorio',exact:true}).click();
    await page.getByLabel('Análisis científico',{exact:true}).selectOption('weighted-mean');
    await page.getByLabel('Matriz científica').fill('100\t1\n101\t1\n99\t1\n100.5\t1');
    await page.getByRole('button',{name:'Guardar tabla',exact:true}).click();
    await page.getByRole('button',{name:'Ejecutar análisis',exact:true}).click();
    await expect(page.getByTestId('engine-result')).toContainText('100.125',{timeout:60000});
    await page.getByRole('button',{name:'Exportar Excel completo',exact:true}).click();
    await page.getByRole('button',{name:'Exportar análisis JSON',exact:true}).click();
    await page.getByRole('button',{name:'Exportar gráfico SVG',exact:true}).click();
    await page.reload();await page.getByRole('tab',{name:'Laboratorio',exact:true}).click();
    await page.getByLabel('Resultados guardados',{exact:true}).selectOption('0');
    await expect(page.getByTestId('engine-result')).toContainText('100.125');
    await page.getByRole('button',{name:'Guardar proyecto',exact:true}).click();
    await page.reload();await page.getByRole('tab',{name:'Isocronas',exact:true}).click();await page.getByText('Detalle numérico y trazabilidad',{exact:true}).click();await expect(page.getByTestId('scientific-result')).toContainText('"slope": 2');
    const files=await fs.readdir(downloads);for(const suffix of ['.isoplot.json','.xlsx','.svg'])if(!files.some(f=>f.endsWith(suffix)))throw Error('Exportación faltante: '+suffix);
    const projectFile=files.filter(f=>f.endsWith('.isoplot.json')).at(-1);
    await page.getByLabel('Abrir proyecto ISOPLOT').setInputFiles(path.join(downloads,projectFile));await expect(page.getByRole('status').first()).toContainText('huella verificada');
    const remote=await page.evaluate(async()=>{try{await fetch('https://example.com');return 'unexpected'}catch{return 'blocked'}});if(remote!=='blocked')throw Error('La app permite salida de red');
    if(errors.length)throw Error('Errores de interfaz: '+errors.join('; '));
    await app.close();app=await electron.launch(launch);const restarted=await app.firstWindow();
    await expect(restarted.getByText('Prueba sin conexión',{exact:true})).toBeVisible();
    await restarted.getByRole('link',{name:'Abrir',exact:true}).first().click();await restarted.getByRole('tab',{name:'Isocronas',exact:true}).click();await restarted.getByText('Detalle numérico y trazabilidad',{exact:true}).click();await expect(restarted.getByTestId('scientific-result')).toContainText('"slope": 2');
    await restarted.getByRole('tab',{name:'Laboratorio',exact:true}).click();await restarted.getByLabel('Resultados guardados',{exact:true}).selectOption('0');await expect(restarted.getByTestId('engine-result')).toContainText('100.125');
    console.log(JSON.stringify({status:'passed',flow:'create/import/correlated-regression/save/reload/reopen/export-XLSX/export-SVG/catalog/native-process-restart',externalNetwork:'blocked',files,pageErrors:errors},null,2));
  }catch(e){console.error('Desktop test failed:',e);await page.screenshot({path:path.join(root,'test-results','failure.png')}).catch(()=>{});throw e;}
  finally{const child=app.process(),timer=setTimeout(()=>child.kill(),10000);try{await app.close()}finally{clearTimeout(timer)}}
}
run().catch(e=>{console.error(e);process.exitCode=1});
