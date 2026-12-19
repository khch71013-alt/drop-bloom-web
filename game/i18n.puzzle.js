// Puzzle strings, one line per language in the order of KEYS ('|' between them; {n} {par} {p} {d} are filled in).
const KEYS = `title.puzzle export.gif pz.gifDone pz.gifNone pz.intro pz.moves pz.paints pz.tools pz.goals pz.undo pz.reset pz.hint pz.list pz.home pz.hintOff pz.hueOk pz.hueOff pz.winTitle pz.winMoves pz.next pz.again
pz.ch.tilt pz.ch.mix pz.ch.tape pz.ch.straw pz.ch.dryer pz.ch.salt pz.ch.alcohol pz.ch.all
pz.tip.tilt pz.tip.mix pz.tip.tape pz.tip.straw pz.tip.dryer pz.tip.salt pz.tip.alcohol pz.tip.all
pz.tool.tape pz.tool.blow pz.tool.alcohol pz.tool.salt pz.tool.dry pz.tool.mist
pz.toolTip.tape pz.toolTip.blow pz.toolTip.alcohol pz.toolTip.salt pz.toolTip.dry pz.toolTip.mist
pz.no.noPaint pz.no.noTool pz.do.drop pz.do.tilt
pz.pig.yellow pz.pig.rose pz.pig.blue pz.pig.ultra pz.pig.scarlet pz.pig.turq
pz.lv.stream pz.lv.corner pz.lv.river pz.lv.pockets pz.lv.leaf pz.lv.fruit pz.lv.confluence pz.lv.dam pz.lv.twodams pz.lv.breath pz.lv.fork pz.lv.layers pz.lv.glaze pz.lv.spill pz.lv.twospills pz.lv.flower pz.lv.garden pz.lv.storm`.split(/\s+/);
const TEXT = {
  ko: `퍼즐|번지는 과정 GIF|GIF를 저장했습니다: 사진 › Drop Bloom 폴더|아직 담긴 과정이 없습니다. 먼저 그려 보세요.|우물에 물감을 떨어뜨리고 판을 기울여, 물길 끝을 정해진 색으로 채웁니다. 시간 제한은 없고 되돌리기는 자유입니다.|{n}수 · 목표 {par}수|물감|도구|채울 곳|되돌리기|처음부터|힌트|레벨 목록|처음 화면|힌트는 정답 길 위에 있을 때만 보입니다. 되돌리거나 처음부터 해 보세요.|색 맞음|색 다름|완성|{n}수에 완성 · 목표 {par}수|다음|다시
기울이기|섞기|마스킹 테이프|빨대|드라이어|소금|알코올|모두 함께
우물에 방울을 떨어뜨리고 화살표로 판을 기울이세요. 물은 막힌 곳까지 흐릅니다.|두 색이 같은 곳에 모이면 섞입니다.|점선 자리를 누르면 테이프를 붙이거나 뗍니다. 물은 테이프를 넘지 못합니다.|빨대를 고르고 물감 위에서 불 방향으로 끌어 놓으세요.|말린 물감은 더 이상 흐르지 않습니다. 분무기로 물길을 다시 적셔야 다음 물감이 흐릅니다.|소금은 주변의 물과 물감을 빨아들입니다. 먼저 쏟아진 것을 치우세요.|알코올 방울은 물감을 사방으로 밀어냅니다.|지금까지의 도구를 함께 씁니다.
테이프|빨대|알코올|소금|드라이어|분무기
판의 점선 자리를 눌러 붙이고 뗍니다|물감 위에서 불 방향으로 끌어 놓기|누른 자리에서 물감이 사방으로 물러남|누른 자리의 물과 물감을 빨아들임|판 전체를 말려 고정|물길을 다시 적심
그 물감은 다 썼습니다|그 도구는 남지 않았거나 여기서는 쓸 수 없습니다|{p} 떨어뜨리기|{d} 기울이기
노랑|장미색|파랑|군청|다홍|청록
시냇물|모퉁이|강줄기|두 주머니|잎사귀|과일 둘|합류|둑|세 항아리|입김|굽은 길|양끝|세 칸|쏟은 물감|두 얼룩|꽃|정원|폭풍 뒤`,
  en: `Puzzles|Spreading GIF|GIF saved to Pictures › Drop Bloom|Nothing recorded yet. Paint something first.|Drop paint in a well, tip the board, and fill the ends of the channels with the colours asked for. No time limit, and undo is free.|{n} moves · par {par}|Paint|Tools|To fill|Undo|Restart|Hint|Levels|Title|Hints work while you are on the solution's path. Undo or restart.|right colour|wrong colour|Finished|Done in {n} moves · par {par}|Next|Again
Tilting|Mixing|Masking tape|The straw|The dryer|Salt|Alcohol|All together
Put a drop in the well, then tip the board with the arrows. Water runs until something stops it.|Two colours that gather in one place mix.|Press a dotted slot to put tape on or peel it off. Water cannot cross tape.|Pick the straw, then drag over the paint the way you want to blow.|Dried paint no longer flows. Spray the channels wet again before the next paint.|Salt drinks up the water and paint around it. Clear the spill first.|A drop of alcohol drives paint away on every side.|Every tool so far, together.
Tape|Straw|Alcohol|Salt|Dryer|Spray
Press a dotted slot on the board|Drag over the paint the way you want to blow|Paint flees from where you press|Drinks up water and paint where you press|Dries and fixes the whole sheet|Wets the channels again
That paint is used up|That tool is used up or not allowed here|drop {p}|tilt {d}
yellow|rose|blue|ultramarine|scarlet|turquoise
Stream|Corner|River|Two pockets|Leaf|Two fruits|Confluence|Dam|Three jars|Breath|Winding way|Both ends|Three in a row|Spilled paint|Two stains|Flower|Garden|After the storm`,
  ja: `パズル|にじみのGIF|GIFを保存しました: ピクチャ › Drop Bloom|まだ記録がありません。まず描いてみてください。|くぼみに絵の具を落とし、板を傾けて、水路の先を決められた色で満たします。時間制限はなく、元に戻すのも自由です。|{n}手 · 目標 {par}手|絵の具|道具|満たす所|元に戻す|最初から|ヒント|レベル一覧|タイトル|ヒントは正解の道の上でだけ見られます。元に戻すか最初からどうぞ。|色が合う|色が違う|完成|{n}手で完成 · 目標 {par}手|次へ|もう一度
傾ける|混ぜる|マスキングテープ|ストロー|ドライヤー|塩|アルコール|全部いっしょに
くぼみに一滴落とし、矢印で板を傾けます。水は止められる所まで流れます。|二つの色が同じ所に集まると混ざります。|点線の所を押すとテープを貼る・はがす。水はテープを越えられません。|ストローを選び、絵の具の上で吹く向きにドラッグします。|乾いた絵の具はもう流れません。霧吹きで水路を濡らしてから次の絵の具を。|塩はまわりの水と絵の具を吸います。まずこぼれた物を片付けましょう。|アルコールの一滴は絵の具を四方へ押しやります。|これまでの道具を全部使います。
テープ|ストロー|アルコール|塩|ドライヤー|霧吹き
板の点線の所を押す|吹く向きにドラッグ|押した所から絵の具が逃げる|押した所の水と絵の具を吸う|板全体を乾かして定着|水路をもう一度濡らす
その絵の具はもうありません|その道具はもうないか、ここでは使えません|{p}を落とす|{d}に傾ける
黄|ばら色|青|群青|緋色|青緑
小川|曲がり角|川筋|二つのくぼ地|葉っぱ|二つの果物|合流|堰|三つの壺|息|曲がり道|両端|三つ並び|こぼれた絵の具|二つの染み|花|庭|嵐のあと`,
  zh: `谜题|晕染过程 GIF|GIF 已保存到 图片 › Drop Bloom|还没有记录，先画一画吧。|把颜料滴进水洼，倾斜画板，把水道尽头填成指定的颜色。没有时间限制，可以随意撤销。|{n} 步 · 目标 {par} 步|颜料|工具|要填的地方|撤销|重来|提示|关卡列表|标题画面|只有走在解法上时才有提示。请撤销或重来。|颜色对|颜色不对|完成|{n} 步完成 · 目标 {par} 步|下一关|再来
倾斜|混色|遮盖胶带|吸管|吹风机|盐|酒精|全部一起
在水洼滴一滴，用箭头倾斜画板。水会一直流到被挡住。|两种颜色聚在一处就会混合。|点虚线处贴上或撕下胶带。水过不了胶带。|选吸管，在颜料上朝要吹的方向拖动。|干了的颜料不再流动。先用喷壶打湿水道，再放下一种颜料。|盐会吸走周围的水和颜料。先清掉洒出来的。|一滴酒精会把颜料推向四周。|到目前为止的工具一起用。
胶带|吸管|酒精|盐|吹风机|喷壶
点画板上的虚线处|朝要吹的方向拖动|颜料从点的地方退开|吸走点的地方的水和颜料|吹干并固定整张|再次打湿水道
这种颜料用完了|这个工具用完了或这里不能用|滴{p}|向{d}倾斜
黄|玫瑰|蓝|群青|朱红|青绿
小溪|转角|河流|两个口袋|叶子|两个果子|汇流|堤坝|三个罐子|一口气|弯路|两端|三格|洒出的颜料|两处污渍|花|花园|暴风之后`,
  'zh-TW': `謎題|暈染過程 GIF|GIF 已儲存到 圖片 › Drop Bloom|還沒有紀錄，先畫一畫吧。|把顏料滴進水窪，傾斜畫板，把水道盡頭填成指定的顏色。沒有時間限制，可以隨意復原。|{n} 步 · 目標 {par} 步|顏料|工具|要填的地方|復原|重來|提示|關卡列表|標題畫面|只有走在解法上時才有提示。請復原或重來。|顏色對|顏色不對|完成|{n} 步完成 · 目標 {par} 步|下一關|再來
傾斜|混色|遮蓋膠帶|吸管|吹風機|鹽|酒精|全部一起
在水窪滴一滴，用箭頭傾斜畫板。水會一直流到被擋住。|兩種顏色聚在一處就會混合。|點虛線處貼上或撕下膠帶。水過不了膠帶。|選吸管，在顏料上朝要吹的方向拖曳。|乾了的顏料不再流動。先用噴壺打濕水道，再放下一種顏料。|鹽會吸走周圍的水和顏料。先清掉灑出來的。|一滴酒精會把顏料推向四周。|到目前為止的工具一起用。
膠帶|吸管|酒精|鹽|吹風機|噴壺
點畫板上的虛線處|朝要吹的方向拖曳|顏料從點的地方退開|吸走點的地方的水和顏料|吹乾並固定整張|再次打濕水道
這種顏料用完了|這個工具用完了或這裡不能用|滴{p}|向{d}傾斜
黃|玫瑰|藍|群青|朱紅|青綠
小溪|轉角|河流|兩個口袋|葉子|兩個果子|匯流|堤壩|三個罐子|一口氣|彎路|兩端|三格|灑出的顏料|兩處污漬|花|花園|暴風之後`,
  de: `Rätsel|Verlauf als GIF|GIF gespeichert in Bilder › Drop Bloom|Noch nichts aufgezeichnet. Male zuerst etwas.|Tropfe Farbe in eine Mulde, kippe das Brett und fülle die Enden der Rinnen mit den verlangten Farben. Kein Zeitlimit, Rückgängig ist frei.|{n} Züge · Ziel {par}|Farbe|Werkzeug|Zu füllen|Rückgängig|Neu beginnen|Tipp|Levels|Titel|Tipps gibt es nur auf dem Lösungsweg. Rückgängig machen oder neu beginnen.|Farbe stimmt|falsche Farbe|Fertig|Fertig in {n} Zügen · Ziel {par}|Weiter|Nochmal
Kippen|Mischen|Abklebeband|Strohhalm|Föhn|Salz|Alkohol|Alles zusammen
Setze einen Tropfen in die Mulde und kippe das Brett mit den Pfeilen. Wasser läuft, bis es aufgehalten wird.|Zwei Farben an einem Ort mischen sich.|Ein gepunktetes Feld anklicken: Band auf oder ab. Wasser kommt nicht über Band.|Strohhalm wählen und über der Farbe in Blasrichtung ziehen.|Getrocknete Farbe fließt nicht mehr. Besprühe die Rinnen, bevor neue Farbe kommt.|Salz saugt Wasser und Farbe ringsum auf. Räume zuerst den Klecks weg.|Ein Tropfen Alkohol treibt die Farbe nach allen Seiten.|Alle bisherigen Werkzeuge zusammen.
Band|Strohhalm|Alkohol|Salz|Föhn|Sprüher
Gepunktetes Feld auf dem Brett anklicken|In Blasrichtung ziehen|Farbe weicht von der Stelle zurück|Saugt Wasser und Farbe an der Stelle auf|Trocknet und fixiert das ganze Blatt|Macht die Rinnen wieder nass
Diese Farbe ist aufgebraucht|Werkzeug aufgebraucht oder hier nicht erlaubt|{p} tropfen|{d} kippen
Gelb|Rosa|Blau|Ultramarin|Scharlach|Türkis
Bach|Ecke|Fluss|Zwei Taschen|Blatt|Zwei Früchte|Zusammenfluss|Damm|Drei Krüge|Atem|Windungen|Beide Enden|Drei in einer Reihe|Verschüttete Farbe|Zwei Flecken|Blume|Garten|Nach dem Sturm`,
  fr: `Énigmes|GIF de la diffusion|GIF enregistré dans Images › Drop Bloom|Rien d’enregistré. Peignez d’abord.|Déposez de la peinture dans un creux, inclinez la planche et remplissez le bout des canaux avec les couleurs demandées. Pas de limite de temps, annulation libre.|{n} coups · objectif {par}|Peinture|Outils|À remplir|Annuler|Recommencer|Indice|Niveaux|Titre|Les indices suivent le chemin de la solution. Annulez ou recommencez.|bonne couleur|autre couleur|Terminé|Terminé en {n} coups · objectif {par}|Suivant|Rejouer
Incliner|Mélanger|Ruban de masquage|La paille|Le sèche-cheveux|Le sel|L’alcool|Tout ensemble
Mettez une goutte dans le creux puis inclinez avec les flèches. L’eau court jusqu’à un obstacle.|Deux couleurs réunies se mélangent.|Cliquez un emplacement pointillé pour poser ou retirer le ruban. L’eau ne le traverse pas.|Choisissez la paille et glissez sur la peinture dans le sens du souffle.|La peinture sèche ne coule plus. Vaporisez les canaux avant la suivante.|Le sel boit l’eau et la peinture autour de lui. Nettoyez d’abord la tache.|Une goutte d’alcool chasse la peinture de tous côtés.|Tous les outils réunis.
Ruban|Paille|Alcool|Sel|Sèche-cheveux|Vaporisateur
Cliquez un emplacement pointillé|Glissez dans le sens du souffle|La peinture fuit l’endroit cliqué|Boit l’eau et la peinture à cet endroit|Sèche et fixe toute la feuille|Remouille les canaux
Cette peinture est épuisée|Outil épuisé ou interdit ici|goutte {p}|incliner {d}
jaune|rose|bleu|outremer|écarlate|turquoise
Ruisseau|Coin|Rivière|Deux poches|Feuille|Deux fruits|Confluent|Barrage|Trois jarres|Souffle|Chemin tortueux|Les deux bouts|Trois à la file|Peinture renversée|Deux taches|Fleur|Jardin|Après l’orage`,
  es: `Puzles|GIF del proceso|GIF guardado en Imágenes › Drop Bloom|Aún no hay nada grabado. Pinta algo primero.|Deja caer pintura en un hueco, inclina la tabla y llena el final de los canales con los colores pedidos. Sin límite de tiempo y con deshacer libre.|{n} jugadas · meta {par}|Pintura|Herramientas|Por llenar|Deshacer|Reiniciar|Pista|Niveles|Inicio|Las pistas siguen el camino de la solución. Deshaz o reinicia.|color correcto|otro color|Terminado|Hecho en {n} jugadas · meta {par}|Siguiente|Otra vez
Inclinar|Mezclar|Cinta de enmascarar|La pajita|El secador|La sal|El alcohol|Todo junto
Pon una gota en el hueco e inclina con las flechas. El agua corre hasta que algo la detiene.|Dos colores que se juntan se mezclan.|Pulsa una ranura punteada para poner o quitar cinta. El agua no la cruza.|Elige la pajita y arrastra sobre la pintura hacia donde soplar.|La pintura seca ya no corre. Rocía los canales antes de la siguiente.|La sal bebe el agua y la pintura de alrededor. Limpia primero lo derramado.|Una gota de alcohol aparta la pintura hacia todos lados.|Todas las herramientas juntas.
Cinta|Pajita|Alcohol|Sal|Secador|Rociador
Pulsa una ranura punteada|Arrastra hacia donde soplar|La pintura huye de donde pulsas|Bebe agua y pintura donde pulsas|Seca y fija toda la hoja|Moja de nuevo los canales
Esa pintura se acabó|Herramienta agotada o no permitida aquí|gota de {p}|inclinar {d}
amarillo|rosa|azul|ultramar|escarlata|turquesa
Arroyo|Esquina|Río|Dos bolsillos|Hoja|Dos frutas|Confluencia|Presa|Tres jarras|Aliento|Camino sinuoso|Ambos extremos|Tres en fila|Pintura derramada|Dos manchas|Flor|Jardín|Tras la tormenta`,
  pt: `Quebra-cabeças|GIF do processo|GIF salvo em Imagens › Drop Bloom|Nada gravado ainda. Pinte algo primeiro.|Pingue tinta num poço, incline a prancha e encha o fim dos canais com as cores pedidas. Sem limite de tempo e com desfazer livre.|{n} jogadas · meta {par}|Tinta|Ferramentas|A encher|Desfazer|Recomeçar|Dica|Níveis|Início|As dicas seguem o caminho da solução. Desfaça ou recomece.|cor certa|outra cor|Pronto|Feito em {n} jogadas · meta {par}|Próximo|De novo
Inclinar|Misturar|Fita de mascarar|O canudo|O secador|O sal|O álcool|Tudo junto
Ponha uma gota no poço e incline com as setas. A água corre até algo a deter.|Duas cores que se juntam se misturam.|Clique numa fenda pontilhada para pôr ou tirar fita. A água não a atravessa.|Escolha o canudo e arraste sobre a tinta na direção do sopro.|Tinta seca não corre mais. Borrife os canais antes da próxima.|O sal bebe a água e a tinta ao redor. Limpe primeiro o que derramou.|Uma gota de álcool afasta a tinta para todos os lados.|Todas as ferramentas juntas.
Fita|Canudo|Álcool|Sal|Secador|Borrifador
Clique numa fenda pontilhada|Arraste na direção do sopro|A tinta foge de onde você clica|Bebe água e tinta onde você clica|Seca e fixa a folha toda|Molha os canais de novo
Essa tinta acabou|Ferramenta esgotada ou não permitida aqui|pingar {p}|inclinar {d}
amarelo|rosa|azul|ultramar|escarlate|turquesa
Riacho|Esquina|Rio|Dois bolsos|Folha|Duas frutas|Confluência|Represa|Três jarros|Sopro|Caminho sinuoso|As duas pontas|Três em fila|Tinta derramada|Duas manchas|Flor|Jardim|Depois da tempestade`,
  ru: `Головоломки|GIF растекания|GIF сохранён: Изображения › Drop Bloom|Пока ничего не записано. Сначала порисуйте.|Капните краску в лунку, наклоните доску и заполните концы каналов нужными цветами. Без ограничения времени, отмена свободна.|Ходов: {n} · цель {par}|Краска|Инструменты|Заполнить|Отменить|Сначала|Подсказка|Уровни|Главный экран|Подсказки работают на пути решения. Отмените ход или начните сначала.|цвет верный|цвет другой|Готово|Готово за {n} · цель {par}|Дальше|Ещё раз
Наклон|Смешивание|Малярная лента|Трубочка|Фен|Соль|Спирт|Всё вместе
Капните в лунку и наклоните доску стрелками. Вода бежит, пока её не остановят.|Два цвета, собравшись вместе, смешиваются.|Нажмите на пунктир, чтобы наклеить или снять ленту. Вода через неё не пройдёт.|Выберите трубочку и проведите по краске туда, куда дуть.|Сухая краска больше не течёт. Опрыскайте каналы перед следующей.|Соль впитывает воду и краску вокруг. Сначала уберите пролитое.|Капля спирта гонит краску во все стороны.|Все инструменты вместе.
Лента|Трубочка|Спирт|Соль|Фен|Пульверизатор
Нажмите на пунктир на доске|Проведите туда, куда дуть|Краска отступает от места нажатия|Впитывает воду и краску в месте нажатия|Сушит и закрепляет весь лист|Снова смачивает каналы
Эта краска кончилась|Инструмент кончился или здесь запрещён|капля: {p}|наклон {d}
жёлтая|розовая|синяя|ультрамарин|алая|бирюзовая
Ручей|Угол|Река|Два кармана|Лист|Два плода|Слияние|Плотина|Три кувшина|Дыхание|Извилистый путь|Оба конца|Три в ряд|Пролитая краска|Два пятна|Цветок|Сад|После бури`,
};
export const PUZZLE = Object.fromEntries(Object.entries(TEXT).map(([l, s]) => {
  const v = s.split(/[|\n]/);
  if (v.length !== KEYS.length) console.error('i18n.puzzle', l, v.length, KEYS.length);
  return [l, Object.fromEntries(KEYS.map((k, i) => [k, v[i]]))];
}));
