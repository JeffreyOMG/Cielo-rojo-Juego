// ═══ CAP 1 · TRAMA · noche_en_la_bodega · 01/01 ═══ contiene: NIGHT, setNoSignal, el, makePistol, g, GUN, showGunHUD, gunHudSet ═══ (fragmento: build.py une todo; ver INDICE_FUNCIONES.txt)
    // ============================================================
    // v48 · La noche en la bodega: salida bloqueada, horas, sin luz ni señal, golpes en la puerta del súper,
    //        puerta del callejón tras las cajas, sombras, pistola del guardia que no funciona
    // ============================================================
    const NIGHT = { gun: null, gunTaken: false, pileReady: false, pound: null, t0: 0, rosaGo: false };
    // v100: ya NO hay cuadro «SIN SEÑAL» en la pantalla. La falta de señal solo se ve en el celular (barra de estado, breve),
    //       y el corte de luz deja la corriente cortada: el interruptor de la bodega no enciende (window.__POWER_OUT).
    function setNoSignal(v) {
      const old = document.getElementById('noSignalBadge'); if (old) old.remove();   // por si quedó uno de una partida guardada
      window.__NO_SIGNAL = !!v; window.__POWER_OUT = !!v;
      const sys = document.querySelector('#phone .ptSys');
      if (sys) {
        let tag = document.getElementById('ptNoSig');
        if (v && !tag) { tag = document.createElement('span'); tag.id = 'ptNoSig'; tag.textContent = 'Sin señal'; tag.style.cssText = 'font:700 10px Arial,sans-serif;color:#ff7a6a;margin-right:5px;letter-spacing:.3px'; sys.insertBefore(tag, sys.firstChild); }
        if (!v && tag) tag.remove();
        const sig = sys.querySelector('.ptSig'); if (sig) sig.style.opacity = v ? '0.25' : '';
      }
      const sw = window.WAREHOUSE_SWITCH; if (sw && sw.setPower) sw.setPower(!v);
    }
    function makePistol(x, z) {                   // v55: la pistola 9 mm del guardia, tirada de costado en el piso
      const g = Pistol.build({ scale: 1.45 });
      g.rotation.set(0, 0.7, Math.PI / 2); g.position.set(x, 0.035, z); G.scene.add(g); return g;
    }
    const GUN = { mag: 12, magMax: 12, reserve: 24 };   // cargador / reserva (ajustables)
    function showGunHUD() {                       // v55: abajo a la derecha, solo el tipo de arma y la cantidad de balas
      if (document.getElementById('gunHud')) return;
      const el = document.createElement('div'); el.id = 'gunHud';
      el.style.cssText = 'position:fixed;right:22px;bottom:22px;z-index:45;min-width:170px;padding:9px 16px 10px;background:linear-gradient(160deg,rgba(18,20,26,.88),rgba(8,9,12,.88));border:2px solid #000;border-radius:12px;box-shadow:0 0 0 2px rgba(255,255,255,.12),0 6px 18px rgba(0,0,0,.5);color:#fff;font-family:Arial,sans-serif;text-align:right;pointer-events:none;transform:translateY(30px);opacity:0;transition:transform .5s,opacity .5s';
      el.innerHTML = '<div style="font:700 11px Arial,sans-serif;letter-spacing:2px;color:#9aa0ac">PISTOLA · 9 MM</div>' +
        '<div style="line-height:1;margin-top:4px"><span id="gunMag" style="font:900 40px Impact,Arial Black,sans-serif;letter-spacing:1px">' + GUN.mag + '</span>' +
        '<span id="gunRes" style="font:800 17px Arial,sans-serif;color:#b9bec8;margin-left:6px">/ ' + GUN.reserve + '</span></div>';
      document.body.appendChild(el);
      requestAnimationFrame(() => { el.style.transform = 'none'; el.style.opacity = 1; });
    }
    function gunHudSet(mag, reserve) {   // API para cuando se agregue disparar/recargar
      GUN.mag = mag; if (reserve !== undefined) GUN.reserve = reserve;
      const m = document.getElementById('gunMag'), r = document.getElementById('gunRes'); if (m) m.textContent = mag; if (r) r.textContent = '/ ' + GUN.reserve;
    }
    window.GUNHUD = { show: showGunHUD, set: gunHudSet };
