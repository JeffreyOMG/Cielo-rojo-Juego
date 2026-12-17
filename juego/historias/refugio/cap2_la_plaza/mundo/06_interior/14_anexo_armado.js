// ═══ CAP 2 · MUNDO · interior · 06/07 (parte 14) ═══ contiene: mallAnexo (v172 · arma el anexo «Plaza de las Américas»; se llama al final de showMall; PARTE 1: rotonda + entrada monumental + primer tramo de las 4 alas · PARTE 2: alas en L/T + circuito · PARTE 3: niveles, escaleras, ascensores, puentes · PARTE 4: locales, anclas, islas · PARTE 5: zona de comidas · PARTE 6: cine · PARTE 7: servicios, mobiliario, gente) ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    function mallAnexo(c) {
      if (ANEXO.built) return ANEXO;
      ANEXO.built = true;
      const T = nxBase(c);
      nxRotonda(T);      // plazoleta central, domo, columnas, fuente, mobiliario, 4 alas (primer tramo)
      nxNiveles(T, c);   // v174 · PARTE 3: balcones en anillo (niveles 2 y 3), escaleras eléctricas, ascensores panorámicos y puentes
      nxCircuito(T);
      nxLocales(T);
      nxComidas(T);
      nxCine(T);         // v177 · PARTE 6: cine · PARTE 7: servicios, mobiliario, gente (fachada, lobby, control de boletos, pasillo de salas, 8 salas escalonadas)      // v176 · PARTE 5: zona de comidas · PARTE 6: cine · PARTE 7: servicios, mobiliario, gente (salón, 8 puestos, mesas, baños)      // v175 · PARTE 4: 21 locales, 3 anclas y 10 islas     // v173 · PARTE 2: alas en L y T + corredor perimetral (circuito)
      nxLocalesNiveles(T); // v182 · PARTE 9: locales en los niveles 2 y 3 de la rotonda
      nxBanosRotonda(T); // v190 · PARTE 11: baños HOMBRES / MUJERES en la rotonda (planta baja y niveles 2 y 3)
      nxServicios(T);    // v180 · PARTE 7: cajeros, baños del pasillo oeste, letreros, mobiliario y gente
      nxVida(T);         // v186 · PARTE 10: proyección y público en el cine, comensales sentados en la zona de comidas
      nxEntrada(T);      // v191 · salón «Entrada Oeste» de 24 m de la rotonda al atrio
      MALL.anexo = ANEXO;
      return ANEXO;
    }
