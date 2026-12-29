// Looks próprios da 41Filmes. Pra afinar a cor, mexa só aqui.
// contraste/pivo: curva · preto/branco: pretos levantados e brancos contidos · sat: saturação
// sombra/luz: tinta RGB somada nas sombras/altas · teal: azul → petróleo · oliva: verde → oliva
// fx: grão, haze, halation e vinheta com que o look abre (0 a 100)
const LOOKS = [
  { id:'original',  nome:'Original',  contraste:1,    pivo:.5,  preto:0,    branco:1,   sat:1,   sombra:[0,0,0],          luz:[0,0,0],          teal:0,  oliva:0,  fx:{grao:0, haze:0, hal:0, vin:0} },
  // família flash: compacta digital, pele rosada, luz dura
  { id:'flash',     nome:'Flash',     contraste:1.2,  pivo:.42, preto:.015, branco:1,   sat:1.1, sombra:[-.012,-.002,.02], luz:[.03,.004,.004],   teal:.1, oliva:.3, nit:.8, fx:{flash:80,arr:0, grao:16,haze:4, hal:0, vin:24} },
  { id:'arrasto',   nome:'Arrasto',   contraste:1.16, pivo:.42, preto:.02,  branco:1,   sat:1.2, sombra:[.02,-.012,.03],   luz:[.035,.002,-.01],  teal:0,  oliva:.3, nit:.5, fx:{flash:62,arr:60,grao:20,haze:10,hal:24,vin:18} },
  { id:'digicam',   nome:'Digicam',   contraste:1.18, pivo:.36, preto:.0,   branco:1,   sat:1.2, sombra:[-.03,.004,.06],   luz:[-.004,.012,.035],  teal:.55,oliva:0,  nit:1.1,fx:{flash:0, arr:0, grao:14,haze:8, hal:0, vin:0} },
  { id:'pelicula',  nome:'Película',  contraste:1.14, pivo:.46, preto:.035, branco:.965,sat:.88, sombra:[-.012,.006,.012], luz:[.035,.012,-.04],  teal:.45,oliva:.45,fx:{grao:32,haze:12,hal:30,vin:18} },
  { id:'beco',      nome:'Beco',      contraste:1.22, pivo:.5,  preto:.03,  branco:.9,  sat:.62, sombra:[.004,.02,-.016],  luz:[.05,.03,-.085],   teal:.9, oliva:1,  fx:{grao:38,haze:6, hal:18,vin:34} },
  { id:'litoral',   nome:'Litoral',   contraste:.94, pivo:.36, preto:.085, branco:1,   sat:.96, sombra:[-.022,.026,.05],  luz:[.02,.02,.004],    teal:.9, oliva:.2, fx:{grao:18,haze:30,hal:14,vin:0} },
  { id:'poente',    nome:'Poente',    contraste:1.06,pivo:.43, preto:.055, branco:.97, sat:1.04,sombra:[.05,-.004,.014],  luz:[.1,.012,-.12],    teal:.2, oliva:.9, fx:{grao:26,haze:34,hal:46,vin:14} },
  { id:'madrugada', nome:'Madrugada', contraste:1.18, pivo:.42, preto:.03,  branco:.95, sat:.8,  sombra:[-.045,.004,.06],  luz:[.03,.012,-.02],   teal:.5, oliva:.7, fx:{grao:44,haze:24,hal:66,vin:32} },
  { id:'prata',     nome:'Prata',     contraste:1.28, pivo:.48, preto:.03,  branco:.96, sat:0,   sombra:[.004,.001,-.003], luz:[.01,.004,-.01],   teal:0,  oliva:0,  fx:{grao:52,haze:10,hal:0, vin:28} },
];
LOOKS.forEach(l => l.fx = { flash:0, arr:0, ...l.fx });
