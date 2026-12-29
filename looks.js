// Looks próprios da 41Filmes. Pra afinar a cor, mexa só aqui.
// ev: luz do look · contraste/pivo: curva · preto/branco: pretos levantados e brancos contidos · sat: saturação
// sombra/luz: tinta RGB somada nas sombras/altas · teal: azul → petróleo · oliva: verde → oliva · nit: nitidez
// led: segura neon e telão · barro: vermelho → terracota · ambar: sombra neutra, luz creme
// denso: cor forte escurece em vez de brilhar · ceu: azul → azul pálido
// fx: filme, grão, haze, halation e vinheta com que o look abre (0 a 100)
const FAMILIAS = [['casa','Da casa'],['negativo','Negativo'],['vintage','Vintage'],['fav','Favoritos']];
const LOOKS = [
  { id:'original',  nome:'Original',  contraste:1,    pivo:.5,  preto:0,    branco:1,   sat:1,   sombra:[0,0,0],          luz:[0,0,0],          teal:0,  oliva:0,  fx:{filme:'limpo',grao:0, haze:0, hal:0, vin:0} },
  { id:'41', fam:'casa', nome:'41',ev:-.3,contraste:1.2,pivo:.36,preto:.03,branco:.94,sat:.84,sombra:[.032,.01,-.018],luz:[.05,.022,-.06],teal:.6,oliva:.75,led:.7,barro:.4,fx:{filme:'35mm',grao:34,haze:10,hal:18,vin:14}},
  { id:'pele', fam:'casa', nome:'Pele',ev:.12,contraste:.88,pivo:.42,preto:.06,branco:.97,sat:.74,sombra:[.03,.014,.008],luz:[.03,.016,0],teal:.35,oliva:.6,led:.9,barro:.1,fx:{filme:'65mm',grao:40,haze:44,hal:14,vin:0}},
  { id:'palco', fam:'casa', nome:'Palco',ev:-.35,contraste:1.42,pivo:.36,preto:0,branco:.95,sat:1.02,sombra:[.012,-.006,.012],luz:[.045,.008,-.03],teal:.1,oliva:0,led:1,barro:.2,fx:{filme:'16mm',grao:34,haze:22,hal:85,vin:26}},
  { id:'madrugada', fam:'casa', nome:'Madrugada',ev:-.5,contraste:1.2,pivo:.34,preto:.035,branco:.9,sat:.72,sombra:[-.05,.012,.075],luz:[.05,.02,-.05],teal:.75,oliva:.7,led:.6,fx:{filme:'16mm',grao:54,haze:26,hal:70,vin:34}},
  { id:'poente', fam:'casa', nome:'Poente',ev:-.05,contraste:1.02,pivo:.42,preto:.07,branco:.98,sat:1.04,sombra:[.07,.004,-.004],luz:[.13,.03,-.17],teal:.1,oliva:1,barro:.1,fx:{filme:'super8',grao:38,haze:42,hal:55,vin:14}},
  { id:'barro', fam:'casa', nome:'Barro',ev:-.2,contraste:1.18,pivo:.4,preto:.05,branco:.9,sat:.72,sombra:[.05,.006,-.02],luz:[.085,.012,-.09],teal:.55,oliva:1,barro:1,fx:{filme:'16mm',grao:40,haze:10,hal:16,vin:18}},
  { id:'compacta', fam:'casa', nome:'Compacta',ev:.15,contraste:1.34,pivo:.42,preto:0,branco:1,sat:1.2,sombra:[-.02,0,.035],luz:[-.004,.008,.02],teal:0,oliva:0,nit:1.2,fx:{filme:'limpo',grao:0,haze:8,hal:0,vin:0}},
  { id:'prata', fam:'casa', nome:'Prata',ev:-.2,contraste:1.45,pivo:.42,preto:.02,branco:.96,sat:0,sombra:[.006,.002,-.004],luz:[.014,.006,-.012],teal:0,oliva:0,fx:{filme:'35mm',grao:72,haze:14,hal:0,vin:28}},
  { id:'viela', fam:'negativo', nome:'Viela',ev:-.5,contraste:1.28,pivo:.4,preto:.012,branco:.95,sat:.86,sombra:[0,0,0],luz:[0,0,0],teal:0,oliva:.6,led:.5,barro:.3,ambar:.9,denso:.85,ceu:.7,fx:{filme:'35mm',grao:12,haze:8,hal:16,vin:10}},
  { id:'banca', fam:'negativo', nome:'Banca',ev:-.2,contraste:1.36,pivo:.42,preto:.03,branco:.95,sat:.92,sombra:[-.03,.018,.012],luz:[.05,.004,-.02],teal:.5,oliva:.5,led:.5,barro:.5,denso:1,ceu:.35,fx:{filme:'35mm',grao:20,haze:6,hal:10,vin:8}},
  { id:'varanda', fam:'negativo', nome:'Varanda',ev:.35,contraste:.86,pivo:.45,preto:.06,branco:1,sat:.78,sombra:[-.01,.022,.02],luz:[.012,.014,.004],teal:.7,oliva:-.3,led:.6,ceu:.35,fx:{filme:'65mm',grao:20,haze:26,hal:6,vin:0}},
  { id:'feira', fam:'negativo', nome:'Feira',ev:-.08,contraste:1.2,pivo:.42,preto:.006,branco:.98,sat:1.2,sombra:[-.004,0,.014],luz:[.008,.006,-.012],teal:.2,oliva:0,led:.4,barro:.3,denso:.8,fx:{filme:'35mm',grao:8,haze:4,hal:6,vin:6}},
  { id:'matine', fam:'negativo', nome:'Matinê',ev:.02,contraste:.94,pivo:.42,preto:.045,branco:.94,sat:.74,sombra:[-.012,.014,.012],luz:[.045,.022,-.035],teal:.6,oliva:.6,led:.8,denso:.5,ceu:.35,fx:{filme:'35mm',grao:12,haze:14,hal:18,vin:0}},
  { id:'album', fam:'vintage', nome:'Álbum',ev:.05,contraste:.86,pivo:.45,preto:.12,branco:.93,sat:.74,sombra:[.05,.012,-.012],luz:[.06,.03,-.12],teal:.5,oliva:.9,led:.5,barro:.4,ceu:.5,fx:{filme:'16mm',grao:28,haze:24,hal:14,vin:14}},
  { id:'verao86', fam:'vintage', nome:'Verão 86',ev:.1,contraste:1.0,pivo:.44,preto:.08,branco:.97,sat:.95,sombra:[.05,-.014,.04],luz:[.09,.006,-.05],teal:.4,oliva:.7,led:.4,barro:.2,fx:{filme:'super8',grao:20,haze:30,hal:40,vin:18}},
  { id:'gaveta', fam:'vintage', nome:'Gaveta',ev:.12,contraste:1.06,pivo:.46,preto:.1,branco:.92,sat:.7,sombra:[-.05,.03,.04],luz:[.03,.034,-.06],teal:.9,oliva:.5,led:.6,ceu:.3,fx:{filme:'16mm',grao:18,haze:34,hal:8,vin:26}},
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
