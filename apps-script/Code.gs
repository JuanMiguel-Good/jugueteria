// Juguetería: la hoja de Google guarda los datos y tu Drive guarda las fotos.
// Pasos de instalación en README.md

var COLUMNAS = ['id', 'nombre', 'precio', 'categoria', 'descripcion', 'caracteristicas', 'vendido', 'foto', 'actualizado'];

// Ejecuta esta función UNA vez desde el editor.
function instalar() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hj = libro.getSheetByName('Juguetes') || libro.insertSheet('Juguetes');
  if (hj.getLastRow() === 0) hj.appendRow(COLUMNAS);
  var ht = libro.getSheetByName('Tienda') || libro.insertSheet('Tienda');
  if (ht.getLastRow() === 0) {
    ht.appendRow(['clave', 'valor']);
    ht.appendRow(['nombre', 'Mi juguetería']);
    ht.appendRow(['whatsapp', '']);
  }
  carpeta_();
}

function doGet() {
  return responder_({ ok: true, db: leer_() });
}

function doPost(e) {
  var candado = LockService.getScriptLock();
  try {
    var p = JSON.parse(e.postData.contents);
    var clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
    if (!clave) throw new Error('Falta crear la CLAVE en la configuración del script.');
    if (p.clave !== clave) {
      Utilities.sleep(2000);
      throw new Error('Clave incorrecta.');
    }
    candado.waitLock(20000);
    if (p.accion === 'tienda') guardarTienda_(p);
    else if (p.accion === 'guardar') guardarJuguete_(p.juguete);
    else if (p.accion === 'vendido') marcarVendido_(p.id, p.v);
    else if (p.accion === 'borrar') borrar_(p.id);
    else if (p.accion !== 'entrar') throw new Error('Acción desconocida.');
    SpreadsheetApp.flush();
    return responder_({ ok: true, db: leer_() });
  } catch (err) {
    return responder_({ ok: false, error: err.message });
  } finally {
    candado.releaseLock();
  }
}

function responder_(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}

function hoja_(nombre) {
  var h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!h) throw new Error('Falta ejecutar la función instalar.');
  return h;
}

// Evita que un texto que empieza con = + - @ se tome como fórmula
function texto_(v, max) {
  var t = String(v == null ? '' : v).slice(0, max);
  return /^[=+\-@]/.test(t) ? "'" + t : t;
}

function urlFoto_(id) {
  return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800' : '';
}

function leer_() {
  var tienda = {};
  hoja_('Tienda').getDataRange().getValues().slice(1).forEach(function (f) { tienda[f[0]] = f[1]; });
  var juguetes = hoja_('Juguetes').getDataRange().getValues().slice(1)
    .filter(function (f) { return f[0]; })
    .map(function (f) {
      return { id: String(f[0]), n: String(f[1]), p: Number(f[2]) || 0, cat: String(f[3]), d: String(f[4]),
        c: String(f[5]), v: f[6] === true || f[6] === 'SI', foto: urlFoto_(f[7]) };
    })
    .reverse();
  return { tienda: String(tienda.nombre || ''), tel: String(tienda.whatsapp || ''), juguetes: juguetes };
}

function guardarTienda_(p) {
  var h = hoja_('Tienda');
  h.getRange('B2:B3').setNumberFormat('@').setValues([
    [texto_(p.tienda || 'Mi juguetería', 30)],
    [String(p.tel || '').replace(/\D/g, '').slice(0, 15)]
  ]);
}

function fila_(id) {
  var ids = hoja_('Juguetes').getDataRange().getValues();
  for (var i = 1; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return { n: i + 1, datos: ids[i] };
  return null;
}

function guardarJuguete_(j) {
  if (!j || !j.n || !j.cat) throw new Error('Faltan el nombre o la categoría.');
  var h = hoja_('Juguetes');
  var actual = j.id ? fila_(j.id) : null;
  if (j.id && !actual) throw new Error('Ese juguete ya no existe.');

  var fotoAnterior = actual ? actual.datos[7] : '';
  var foto = fotoAnterior;
  if (j.foto === '') foto = '';
  else if (j.foto !== 'igual') foto = subirFoto_(j.foto);

  var id = j.id;
  if (!id) {
    // El número nunca se repite, aunque se borren juguetes
    var props = PropertiesService.getScriptProperties();
    var numero = Number(props.getProperty('ULTIMO') || 0) + 1;
    props.setProperty('ULTIMO', String(numero));
    id = 'JU-' + ('00' + numero).slice(-Math.max(3, String(numero).length));
  }

  var fila = [id, texto_(j.n, 80), Math.max(0, Number(j.p) || 0), texto_(j.cat, 40), texto_(j.d, 600),
    texto_(j.c, 600), actual ? actual.datos[6] : 'NO', foto, new Date()];
  if (actual) h.getRange(actual.n, 1, 1, fila.length).setValues([fila]);
  else h.appendRow(fila);

  if (fotoAnterior && fotoAnterior !== foto) papelera_(fotoAnterior);
}

function marcarVendido_(id, vendido) {
  var f = fila_(id);
  if (!f) throw new Error('Ese juguete ya no existe.');
  hoja_('Juguetes').getRange(f.n, 7).setValue(vendido ? 'SI' : 'NO');
}

function borrar_(id) {
  var f = fila_(id);
  if (!f) return;
  hoja_('Juguetes').deleteRow(f.n);
  if (f.datos[7]) papelera_(f.datos[7]);
}

function carpeta_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA');
  if (id) return DriveApp.getFolderById(id);
  var nueva = DriveApp.createFolder('Fotos de la juguetería');
  props.setProperty('CARPETA', nueva.getId());
  return nueva;
}

function subirFoto_(dato) {
  var partes = /^data:image\/jpeg;base64,(.+)$/.exec(String(dato));
  if (!partes || partes[1].length > 3000000) throw new Error('La foto no se pudo leer o pesa demasiado.');
  var blob = Utilities.newBlob(Utilities.base64Decode(partes[1]), 'image/jpeg', 'juguete-' + Date.now() + '.jpg');
  var archivo = carpeta_().createFile(blob);
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return archivo.getId();
}

function papelera_(id) {
  try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
}
