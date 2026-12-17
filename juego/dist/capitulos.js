// GENERADO por build.py desde historias/*/historia.json y historias/*/*/capitulo.json. NO EDITAR: cambiá el capitulo.json.
window.REFUGIO_CAPS = [
 {
  "id": "refugio",
  "title": "REFUGIO YA",
  "tag": "Supervivencia · terror",
  "blurb": "Fede trabaja en la caja 3 del súper El Trébol. Un miércoles cualquiera, el teléfono de todos suena a la vez.",
  "locked": false,
  "chapters": [
   {
    "n": 1,
    "title": "El Trébol",
    "sub": "Un día normal",
    "ready": true,
    "page": "index.html",
    "intro": true,
    "resume": true,
    "phases": {
     "arrive": "Llegada",
     "greet": "Con Lucho",
     "luchoTalk": "Con Lucho",
     "phone": "El teléfono",
     "register": "Caja 3",
     "serve": "Caja 3",
     "rosa": "Caja 3",
     "pay": "Caja 3",
     "checkoutUI": "Caja 3",
     "paid": "Caja 3",
     "alert": "La alerta",
     "chaos": "El pánico",
     "toBodega": "El pánico",
     "insideChaos": "La bodega",
     "beto": "La bodega",
     "decide": "La decisión",
     "ending": "El final",
     "street": "La calle",
     "toPharmacy": "La farmacia",
     "pharmacyTalk": "La farmacia",
     "pharmacy": "La farmacia",
     "medTaken": "La farmacia",
     "leavePharmacy": "La farmacia",
     "bodegaBlocked": "La bodega",
     "searchExit": "La bodega",
     "hideCut": "La escondida",
     "shadowsIn": "El escape",
     "exitAlley": "El callejón",
     "medDone": "La farmacia",
     "busCut": "El bus",
     "runCar": "La huida",
     "busEnd": "Continuará…"
    },
    "phaseOrder": [
     "arrive",
     "greet",
     "luchoTalk",
     "phone",
     "register",
     "serve",
     "rosa",
     "pay",
     "checkoutUI",
     "paid",
     "alert",
     "chaos",
     "toBodega",
     "insideChaos",
     "beto",
     "decide",
     "ending",
     "bodegaBlocked",
     "searchExit",
     "hideCut",
     "shadowsIn",
     "exitAlley",
     "street",
     "toPharmacy",
     "pharmacyTalk",
     "pharmacy",
     "medTaken",
     "medDone",
     "leavePharmacy",
     "busCut",
     "runCar",
     "busEnd"
    ],
    "doneAtPhase": "busEnd",
    "checkpoints": {
     "calle": "La calle",
     "farmacia": "La farmacia",
     "medicina": "Medicamento conseguido"
    },
    "endings": {
     "keep": "No abriste la puerta. Todos siguen con vida.",
     "open": "Abriste la puerta. Lucho ya no está."
    },
    "end": {
     "delayMs": 9500,
     "canStay": true,
     "stats": [
      {
       "etiqueta": "la puerta",
       "valores": {
        "open": "Abriste"
       },
       "otro": "No abriste"
      }
     ]
    }
   },
   {
    "n": 2,
    "title": "La Plaza",
    "sub": "Prueba · llega hasta la decisión",
    "ready": true,
    "page": "capitulo2.html",
    "intro": false,
    "resume": false,
    "phases": {
     "c2_ride": "La calle muerta",
     "c2_radio": "La radio",
     "c2_decide": "La decisión",
     "c2_end": "Continuará…"
    },
    "phaseOrder": [],
    "doneAtPhase": null,
    "checkpoints": {},
    "endings": {
     "plaza": "Fueron a la plaza, hacia la luz del refugio.",
     "salir": "Dejaron la ciudad atrás, rumbo al puente del norte."
    },
    "end": {
     "delayMs": 700,
     "canStay": false,
     "stats": [
      {
       "etiqueta": "tu decisión",
       "valores": {
        "plaza": "La plaza"
       },
       "otro": "Salir de la ciudad"
      }
     ]
    }
   },
   {
    "n": 3,
    "title": "Próximamente",
    "sub": "Sin fecha todavía",
    "ready": false
   }
  ]
 },
 {
  "id": "next",
  "title": "???",
  "tag": "Próximamente",
  "blurb": "Otra historia está en camino.",
  "locked": true,
  "chapters": []
 }
];
