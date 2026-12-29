// Looks próprios da 41Filmes. Pra afinar a cor, mexa só aqui.
// contraste/pivo: curva · preto/branco: pretos levantados e brancos contidos · sat: saturação
// sombra/luz: tinta RGB somada nas sombras/altas · teal: azul → petróleo · oliva: verde → oliva
// fx: grão, haze, halation e vinheta com que o look abre (0 a 100)
const LOOKS = [
  { id:'original',  nome:'Original',  contraste:1,    pivo:.5,  preto:0,    branco:1,   sat:1,   sombra:[0,0,0],          luz:[0,0,0],          teal:0,  oliva:0,  fx:{filme:'limpo',grao:0, haze:0, hal:0, vin:0} },
  // compactas digitais
  { id:'compacta',  nome:'Compacta',  contraste:1.2,  pivo:.4,  preto:.006, branco:1,   sat:1.06,sombra:[.004,0,.004],       luz:[.008,.004,-.004], teal:.1, oliva:.4, nit:.45,fx:{filme:'limpo',grao:0, haze:6, hal:6, vin:0} },
  { id:'digicam',   nome:'Digicam',   contraste:1.18, pivo:.36, preto:.0,   branco:1,   sat:1.2, sombra:[-.03,.004,.06],   luz:[-.004,.012,.035],  teal:.55,oliva:0,  nit:1.1,fx:{filme:'limpo',grao:0, haze:8, hal:0, vin:0} },
  { id:'pelicula',  nome:'Película',  contraste:1.14, pivo:.46, preto:.035, branco:.965,sat:.88, sombra:[-.012,.006,.012], luz:[.035,.012,-.04],  teal:.45,oliva:.45,fx:{filme:'35mm',grao:50, haze:12,hal:30,vin:18} },
  { id:'beco',      nome:'Beco',      contraste:1.22, pivo:.5,  preto:.03,  branco:.9,  sat:.62, sombra:[.004,.02,-.016],  luz:[.05,.03,-.085],   teal:.9, oliva:1,  fx:{filme:'16mm',grao:45, haze:6, hal:18,vin:34} },
  { id:'litoral',   nome:'Litoral',   contraste:.94, pivo:.36, preto:.085, branco:1,   sat:.96, sombra:[-.022,.026,.05],  luz:[.02,.02,.004],    teal:.9, oliva:.2, fx:{filme:'35mm',grao:40, haze:30,hal:14,vin:0} },
  { id:'poente',    nome:'Poente',    contraste:1.06,pivo:.43, preto:.055, branco:.97, sat:1.04,sombra:[.05,-.004,.014],  luz:[.1,.012,-.12],    teal:.2, oliva:.9, fx:{filme:'16mm',grao:40, haze:34,hal:46,vin:14} },
  { id:'madrugada', nome:'Madrugada', contraste:1.18, pivo:.42, preto:.03,  branco:.95, sat:.8,  sombra:[-.045,.004,.06],  luz:[.03,.012,-.02],   teal:.5, oliva:.7, fx:{filme:'16mm',grao:60, haze:24,hal:66,vin:32} },
  { id:'prata',     nome:'Prata',     contraste:1.28, pivo:.48, preto:.03,  branco:.96, sat:0,   sombra:[.004,.001,-.003], luz:[.01,.004,-.01],   teal:0,  oliva:0,  fx:{filme:'35mm',grao:70, haze:10,hal:0, vin:28} },
];
// Bitolas: a mesma emulsão em quadros de tamanhos diferentes. mm é a largura do quadro;
// quanto menor, mais o grão cresce na tela e mais a imagem perde definição (suave). amp: força do grão
const FILMES = [
  { id:'limpo',  nome:'Limpo',   mm:0,     suave:0,      amp:0 },
  { id:'65mm',   nome:'65mm',    mm:52.5,  suave:0,      amp:.75 },
  { id:'35mm',   nome:'35mm',    mm:21.95, suave:.0002,  amp:.72 },
  { id:'16mm',   nome:'16mm',    mm:10.26, suave:.00045, amp:.62 },
  { id:'super8', nome:'Super 8', mm:5.79,  suave:.0008,  amp:.55 },
  { id:'8mm',    nome:'8mm',     mm:4.5,   suave:.0011,  amp:.6 },
];
