const express = require('express');
const cors    = require('cors');
const fetch   = require('node-fetch');
const path    = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const HF_TOKEN = process.env.HF_TOKEN || '';

const banco = {
  intencionalidades: [
    'Potenciar la exploración sensorial y el pensamiento creativo a través de experiencias significativas con el entorno natural.',
    'Favorecer el desarrollo de la autonomía, la concentración y el orden interno mediante actividades con propósito.',
    'Estimular el lenguaje oral y la capacidad comunicativa en un ambiente de respeto y escucha activa.',
    'Fomentar el vínculo afectivo con la naturaleza y el cuidado del medio ambiente desde la primera infancia.',
    'Desarrollar la coordinación motriz fina y el control del movimiento a través de materiales concretos.',
    'Propiciar experiencias de pensamiento matemático mediante la manipulación de materiales estructurados.',
    'Enriquecer el repertorio cultural y artístico del niño a través de la expresión libre y el juego simbólico.',
  ],
  recursos: [
    'Pinturas vegetales, papeles de diferentes texturas, pinceles, esponjas, telas, semillas, hojas naturales.',
    'Elementos naturales: lupas, recipientes, tierra, agua, semillas, piedras, palos, flores secas.',
    'Libros ilustrados, títeres, letras móviles, cuentos, tarjetas de vocabulario, material de escritura.',
    'Material de vida práctica Montessori, bloques, recipientes para transvasar, pinzas, botones, cuentas.',
    'Colchonetas, aros, balones, cintas, obstáculos suaves, instrumentos de percusión, cuerdas.',
    'Bandejas de trabajo, delantales, paños de limpieza, vasijas, cubos, materiales de exploración libre.',
  ],
  cuidados: [
    'Lavado de manos antes y después. Supervisión constante. Ambiente seguro y ordenado.',
    'Verificar espacio libre de objetos peligrosos. Hidratación disponible. Ropa cómoda.',
    'Respetar el ritmo individual. Mantener ambiente tranquilo. Atención a alergias o necesidades especiales.',
    'Supervisión cercana con materiales naturales. Espacio ventilado e iluminado. Momentos de descanso.',
  ],
  desarrollos: [
    'Se preparará el ambiente con materiales en bandejas individuales. La docente invitará a explorar con una demostración lenta y precisa. Durante el trabajo libre observará sin intervenir, registrando concentración y respuestas. Al finalizar, conversación de cierre donde los niños expresen sus vivencias.',
    'El espacio se organizará en rincones que inviten a la exploración autónoma. La docente presentará el material en silencio, enfatizando el proceso. Los niños elegirán libremente con qué trabajar y por cuánto tiempo. Se tomará registro fotográfico y notas de observación.',
    'Se iniciará con asamblea breve en círculo presentando el tema con preguntas abiertas y elementos concretos. Los niños explorarán los materiales según su interés. La docente acompañará haciendo preguntas que promuevan el pensamiento. Al cerrar, cada niño compartirá algo de su experiencia.',
  ],
  observaciones: [
    'Se observará el nivel de concentración y el tiempo que sostiene el trabajo autónomo. Se registrará si logran completar el ciclo: tomar, trabajar y devolver el material. Se notará la colaboración espontánea entre pares.',
    'La docente registrará qué materiales captan más atención y si muestran dominio progresivo del movimiento. Se observará la comunicación verbal y no verbal y la autonomía al resolver dificultades.',
    'Se prestará atención a los momentos de concentración profunda. Se registrará la capacidad de seguir secuencias y el cuidado del material. Se observará la interacción social y el respeto por el trabajo del otro.',
  ],
  reflexiones: [
    'Reflexionar sobre qué materiales generaron mayor interés. Evaluar si el ambiente respondió a las necesidades del grupo. Considerar ajustes para la siguiente sesión.',
    'Pensar en cómo potenciar la autonomía de los niños que requieren más acompañamiento. Revisar si la presentación del material fue clara y si el tiempo fue adecuado.',
    'Evaluar el nivel de preparación del ambiente y si los materiales eran apropiados. Reflexionar sobre las intervenciones: ¿fueron oportunas? ¿respetaron el proceso de cada niño/a?',
  ],
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function generarLocal(datos) {
  const exp1 = {
    nombre:          datos.e1nombre         || 'Explorando el mundo con todos mis sentidos',
    intencionalidad: datos.e1intencionalidad || pick(banco.intencionalidades),
    ejes:            datos.e1ejes           || 'Sensorial, Autonomía, Naturaleza',
    recursos:        datos.e1recursos       || pick(banco.recursos),
    cuidado:         datos.e1cuidado        || pick(banco.cuidados),
    desarrollo:      datos.e1desarrollo     || pick(banco.desarrollos),
    observacion:     pick(banco.observaciones),
    reflexion:       pick(banco.reflexiones),
  };
  const exp2 = {
    nombre:          datos.e2nombre         || 'Juego libre y vida en comunidad',
    intencionalidad: datos.e2intencionalidad || pick(banco.intencionalidades),
    ejes:            datos.e2ejes           || 'Vida social, Arte, Movimiento',
    recursos:        datos.e2recursos       || pick(banco.recursos),
    cuidado:         datos.e2cuidado        || pick(banco.cuidados),
    desarrollo:      datos.e2desarrollo     || pick(banco.desarrollos),
    observacion:     pick(banco.observaciones),
    reflexion:       pick(banco.reflexiones),
  };
  return { exp1, exp2 };
}

async function callHF(prompt) {
  const url = 'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3';
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${HF_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs: prompt, parameters: { max_new_tokens: 900, temperature: 0.7, return_full_text: false } }),
  });
  if (!r.ok) throw new Error(`HF ${r.status}`);
  const d = await r.json();
  if (Array.isArray(d) && d[0]?.generated_text) return d[0].generated_text;
  if (d.error) throw new Error(d.error);
  throw new Error('Respuesta HF inesperada');
}

function extraerJSON(txt) {
  const m = txt.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

app.post('/api/generar-planeacion', async (req, res) => {
  const datos = req.body;
  console.log('📋 Planeación solicitada:', datos.nivel, datos.fecha);

  if (HF_TOKEN) {
    try {
      const prompt = `<s>[INST] Eres asistente pedagógica Montessori del Jardín Taquititan, Bogotá. Docente: Jesli Agudelo Zambrano. Nivel: ${datos.nivel}.
Devuelve SOLO JSON válido sin texto extra:
{"exp1":{"nombre":"...","intencionalidad":"...","ejes":"...","recursos":"...","cuidado":"...","desarrollo":"...","observacion":"...","reflexion":"..."},"exp2":{"nombre":"...","intencionalidad":"...","ejes":"...","recursos":"...","cuidado":"...","desarrollo":"...","observacion":"...","reflexion":"..."}}
EXP1: nombre="${datos.e1nombre||'crea uno'}", ejes="${datos.e1ejes||'libre'}", ideas="${datos.e1desarrollo||'crea desarrollo'}"
EXP2: nombre="${datos.e2nombre||'diferente'}", ejes="${datos.e2ejes||'libre'}", ideas="${datos.e2desarrollo||'crea desarrollo'}"
[/INST]`;
      const txt = await callHF(prompt);
      const parsed = extraerJSON(txt);
      if (parsed?.exp1 && parsed?.exp2) {
        return res.json({ ok: true, source: 'huggingface', data: parsed });
      }
    } catch (e) {
      console.log('HF falló, usando local:', e.message);
    }
  }

  return res.json({ ok: true, source: 'local', data: generarLocal(datos) });
});

app.get('/api/status', (req, res) => res.json({ ok: true, message: 'Taquititan API 🌿' }));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => {
  console.log(`\n🌿 TAQUITITAN corriendo en puerto ${PORT}\n`);
});
