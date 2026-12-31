import SwiftUI
import Foundation
import Observation

// Play stores only canonical choices, never arbitrary text in the records.
// The unfinished game retains its draft until submission or end of day.
private let roundNames = ["The Intruder", "Tall Tales", "Outfox", "Clue Chase", "Last Word", "You Said What?"]

private struct Phrase {
    var fr: String
    var en: String
    init(_ french: String, _ english: String) { fr = french; en = english }
}

private struct PlayCard {
    let brief: Phrase
    let options: [Phrase]
    let why: String
    let clues: [Phrase]
    init(_ brief: Phrase, _ choices: [Phrase], _ why: String = "", clues: [Phrase] = []) {
        self.brief = brief
        self.options = choices
        self.why = why
        self.clues = clues
    }
}

private struct PlayPack {
    let intruder, tales, fox, chase: PlayCard
    init(intruder: PlayCard, tales: PlayCard, fox: PlayCard, chase: PlayCard) {
        self.intruder = intruder
        self.tales = tales
        self.fox = fox
        self.chase = chase
    }
}

private enum PlayDeck {
    static let days = 14
    static let table = PlayCard(Phrase("Que mets-tu sur la table ?", "Pick two different items for the table, one per turn."), [
        Phrase("assiette", "Plate"), Phrase("verre", "Glass"), Phrase("serviette", "Napkin"),
        Phrase("fourchette", "Fork"), Phrase("couteau", "Knife"), Phrase("cuillère", "Spoon")
    ])
    static func last(_ index: Int) -> PlayCard {
        if index == 0 { return table }
        let previous = index == days ? all.count - 1 : index - 1
        return PlayCard(Phrase("Quels mots vont ensemble ?", "Pick two different words from the same group, one per turn."), all[previous].fox.options)
    }
    static func tale(_ bluff: Phrase, _ trueStory: Phrase, _ why: String) -> PlayCard {
        PlayCard(Phrase("Où est le mensonge ?", "Which claim is false?"), [bluff, trueStory], why)
    }
    static func chase(_ options: [Phrase], _ clues: [Phrase], _ why: String) -> PlayCard {
        PlayCard(Phrase("Qui suis-je ?", "What am I?"), options, why, clues: clues)
    }
    static let all: [PlayPack] = [
        PlayPack(
            intruder: PlayCard(Phrase("Quel mot peut désigner un lieu et une boisson ?", "Which word can be both a place and a drink?"),
                [Phrase("un café", "Coffee"), Phrase("un thé", "Tea"), Phrase("un jardin", "Garden")], "Un café can mean a coffee or the place that serves it."),
            tales: tale(Phrase("Une souris peut être un oiseau.", "A mouse can be a bird."),
                Phrase("Une souris peut déplacer un curseur.", "A mouse can move a cursor."), "Une souris can be an animal or a computer mouse."),
            fox: PlayCard(Phrase("Que bois-tu sans alcool ?", "Name a non-alcoholic drink."),
                [Phrase("eau", "Water"), Phrase("café", "Coffee"), Phrase("limonade", "Lemonade"), Phrase("jus", "Juice"), Phrase("thé", "Tea"), Phrase("lait", "Milk")]),
            chase: chase([Phrase("un verre", "Glass"), Phrase("une montre", "Watch"), Phrase("un gant", "Glove")],
                [Phrase("On me trouve à une fête.", "You’ll find me at a party."), Phrase("J’ai un pied, mais je ne marche pas.", "I have a foot, but I can’t walk."), Phrase("Je sers à boire.", "You drink from me.")],
                "A stemmed glass is un verre à pied. Un pied usually means a foot.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Tu rates le dernier métro. Quelle option peut venir te chercher à ton adresse ?", "You missed the last metro. Which ride can pick you up at your exact address?"),
                [Phrase("taxi", "taxi"), Phrase("tramway", "tram"), Phrase("téléphérique", "cable car")], "La prise en charge is the pickup. On a taxi meter it also means the initial charge."),
            tales: tale(Phrase("Un arrêt à Lyon oblige à changer de train.", "A stop in Lyon requires changing trains."),
                Phrase("Un billet aller simple indique un seul sens de voyage.", "A one-way ticket covers one direction of travel."), "An arrêt can be a stop where you stay seated. Look for correspondance when you need to change trains."),
            fox: PlayCard(Phrase("Comment vas-tu à la gare ?", "Name a way to get to the station."),
                [Phrase("train", "Train"), Phrase("métro", "Metro"), Phrase("tramway", "Tram"), Phrase("vélo", "Bike"), Phrase("bus", "Bus"), Phrase("taxi", "Taxi")]),
            chase: chase([Phrase("quai", "platform"), Phrase("hall", "concourse"), Phrase("wagon", "carriage"), Phrase("voie", "track")],
                [Phrase("À la gare, on se dit souvent au revoir ici.", "At the station, goodbyes often happen here."), Phrase("La ligne jaune marque ma limite.", "A yellow line marks my edge."), Phrase("Le train part. Je reste sous les pieds de ceux qui attendent le suivant.", "The train leaves. I stay under the feet of those waiting for the next one.")],
                "A carriage leaves with the train. The platform stays behind.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Lequel de ces instruments cache ses cordes derrière des touches ?", "Which instrument hides strings behind keys?"),
                [Phrase("piano", "piano"), Phrase("accordéon", "accordion"), Phrase("orgue d’église", "pipe organ")], "A tiny hammer hits each piano string. All three instruments have keys."),
            tales: tale(Phrase("Dans une devinette, « je donne ma langue au chat » veut dire que je demande un indice.", "In a riddle, “I give my tongue to the cat” is how you ask for a hint."),
                Phrase("Quand j’ai un chat dans la gorge, j’ai la voix enrouée.", "When I have a cat in my throat, my voice is hoarse."), "One cat changes your voice. The other gets your tongue when a riddle defeats you."),
            fox: PlayCard(Phrase("Quel instrument joues-tu ?", "Name a musical instrument."),
                [Phrase("violon", "Violin"), Phrase("guitare", "Guitar"), Phrase("batterie", "Drums"), Phrase("piano", "Piano"), Phrase("flûte", "Flute"), Phrase("trompette", "Trumpet")]),
            chase: chase([Phrase("baguette", "baton"), Phrase("main", "hand"), Phrase("archet", "bow"), Phrase("métronome", "metronome")],
                [Phrase("Un seul geste et toute la salle se tait.", "One gesture and the whole room falls silent."), Phrase("On me regarde pour savoir quand commencer à jouer.", "Players watch me to know when to start."), Phrase("Dans la main du chef, je bats la mesure sans toucher un instrument.", "In the conductor’s hand I beat time without touching an instrument.")],
                "The conductor’s hand sets the tempo too. The baton is what it holds.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Le voleur dit être entré pieds nus. Quelle empreinte le trahit ?", "The thief claims he came in barefoot from the rain. Which wet print gives him away?"),
                [Phrase("semelle", "shoe sole"), Phrase("talon nu", "bare heel"), Phrase("orteil", "toe")], "The pattern of une semelle gives away the shoe. Une empreinte is a print."),
            tales: tale(Phrase("Pour un café serré, on met plus d’eau que pour un allongé.", "A café serré uses more water than a café allongé."),
                Phrase("Dans un café noisette classique, le mot noisette vient de la couleur du café.", "In a classic café noisette, the name comes from the colour of the coffee."), "A serré gets its intensity from using less water. An allongé stretches the shot with more."),
            fox: PlayCard(Phrase("Que mets-tu dans ta poche ?", "Name a small object that fits in a pocket."),
                [Phrase("clé", "Key"), Phrase("carte", "Card"), Phrase("stylo", "Pen"), Phrase("montre", "Watch"), Phrase("billet", "Ticket"), Phrase("pièce", "Coin")]),
            chase: chase([Phrase("parapluie", "umbrella"), Phrase("manteau", "coat"), Phrase("poussette", "pushchair"), Phrase("sac", "bag")],
                [Phrase("Au restaurant, on me laisse souvent près de la porte.", "At a restaurant, I’m often left by the door."), Phrase("Dehors, je prends bien plus de place quand on m’ouvre.", "Outside, I take up much more space when opened."), Phrase("Sous l’averse, mes baleines tendent une toile au-dessus de toi.", "In a downpour, my ribs stretch fabric above you.")],
                "A pushchair folds out too. The umbrella’s ribs stretch fabric overhead.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Quel fruit partage son nom avec une activité au bord de l’eau ?", "Which fruit shares its name with a waterside activity?"),
                [Phrase("pêche", "peach"), Phrase("prune", "plum"), Phrase("figue", "fig")], "Une pêche is a peach. Aller à la pêche means going fishing."),
            tales: tale(Phrase("Sous la chair d’une poire, on trouve un noyau.", "Inside a pear you’ll find one stone."),
                Phrase("Si tu ouvres une cerise ordinaire, tu trouves un seul noyau au centre.", "Cut open an ordinary cherry and you find a single stone inside."), "A pear has a core, but the little seeds inside are pépins. Un pépin can also be a snag."),
            fox: PlayCard(Phrase("Quel fruit choisis-tu pour ton sorbet ?", "Name a fruit for your sorbet."),
                [Phrase("pomme", "Apple"), Phrase("poire", "Pear"), Phrase("banane", "Banana"), Phrase("pêche", "Peach"), Phrase("mangue", "Mango"), Phrase("fraise", "Strawberry")]),
            chase: chase([Phrase("oignon", "onion"), Phrase("ail", "garlic"), Phrase("pomme de terre", "potato"), Phrase("poireau", "leek")],
                [Phrase("Sur la planche, je perds ma peau avant de passer à la poêle.", "On the chopping board, I lose my skin before I hit the pan."), Phrase("Une seule tranche donne toute une série d’anneaux.", "A single slice makes a whole set of rings."), Phrase("Mes couches font pleurer la personne qui me coupe.", "My layers bring tears to the eyes of whoever cuts me.")],
                "Garlic has cloves. An onion sliced across its middle gives you rings.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Le soleil se couche droit devant toi. De quel côté s’étire ton ombre ?", "The sun is setting straight ahead. Where does your shadow stretch?"),
                [Phrase("derrière toi", "behind you"), Phrase("devant toi", "ahead"), Phrase("à gauche", "left")], "The sun is low. Your body casts a long shadow in the other direction."),
            tales: tale(Phrase("« Raconter des salades », c’est répéter des secrets.", "“Telling salads” means repeating secrets."),
                Phrase("« Tomber dans les pommes », c’est perdre connaissance.", "“Falling into apples” means passing out."), "Spilling a secret can be truthful. Someone telling salades is spinning a tall tale."),
            fox: PlayCard(Phrase("Que manges-tu au pique-nique ?", "Name a picnic snack."),
                [Phrase("sandwich", "Sandwich"), Phrase("biscuit", "Biscuit"), Phrase("croissant", "Croissant"), Phrase("chips", "Crisps"), Phrase("fromage", "Cheese"), Phrase("pain", "Bread")]),
            chase: chase([Phrase("peigne", "comb"), Phrase("brosse", "brush"), Phrase("ciseaux", "scissors"), Phrase("pince", "clip")],
                [Phrase("Le coiffeur me glisse dans la poche de son tablier.", "The hairdresser slips me into an apron pocket."), Phrase("Après chaque client, on retire les cheveux qui restent coincés en moi.", "After each customer, someone pulls out the hair caught in me."), Phrase("Mes dents serrées tracent une raie sans couper un seul cheveu.", "My closely spaced teeth part hair without cutting a single strand.")],
                "A brush can part hair too. A comb has a row of teeth in place of bristles.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Quel mot relie le cinéma et les restes au frigo ?", "What links cinema and leftovers in the fridge?"),
                [Phrase("film", "film"), Phrase("rideau", "curtain"), Phrase("siège", "seat")], "Un film plastique wraps leftovers. Un film can also keep you on the sofa."),
            tales: tale(Phrase("Pour un film en anglais, VOSTFR annonce des voix françaises.", "For a film in English, VOSTFR promises French voices."),
                Phrase("À l’époque du cinéma muet, des pianistes jouaient devant le public.", "In the silent film era, pianists played in front of the audience."), "VO keeps the original voices. STFR adds French subtitles. A silent screening can even have a live pianist."),
            fox: PlayCard(Phrase("Où retrouves-tu tes amis ?", "Name a place to meet a friend."),
                [Phrase("parc", "Park"), Phrase("cinéma", "Cinema"), Phrase("café", "Café"), Phrase("musée", "Museum"), Phrase("gare", "Station"), Phrase("plage", "Beach")]),
            chase: chase([Phrase("ombre", "shadow"), Phrase("reflet", "reflection"), Phrase("chien", "dog"), Phrase("écho", "echo")],
                [Phrase("Quand tu cours, je garde ton allure.", "When you run, I keep your pace."), Phrase("À midi, je prends souvent moins de place qu’à cinq heures.", "At noon I often take up less space than at five."), Phrase("Bloque la lumière et ma silhouette apparaît sur le sol.", "Block the light and my outline appears on the ground.")],
                "A reflection follows you too. A shadow changes length with the angle of the light.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Lequel de ces trois champions de la nuit est un mammifère ?", "Which of these night flyers is a mammal?"),
                [Phrase("chauve-souris", "bat"), Phrase("hibou", "owl"), Phrase("papillon de nuit", "moth")], "A bat feeds its young milk. Its French name literally reads bald mouse."),
            tales: tale(Phrase("Pour accélérer sous l’eau, le manchot produit l’essentiel de sa poussée avec ses pattes palmées.", "A penguin generates most of its forward thrust underwater with its webbed feet."),
                Phrase("Sous l’eau, les pattes du manchot l’aident à changer de direction.", "Underwater, a penguin’s feet help it change direction."), "Penguins fly underwater with flipper-like wings. Their feet and tail help with steering."),
            fox: PlayCard(Phrase("Quel animal se cache dans le jardin ?", "Name an animal found in a garden."),
                [Phrase("abeille", "Bee"), Phrase("chat", "Cat"), Phrase("tortue", "Tortoise"), Phrase("oiseau", "Bird"), Phrase("lapin", "Rabbit"), Phrase("fourmi", "Ant")]),
            chase: chase([Phrase("passeport", "passport"), Phrase("carte d’identité", "ID card"), Phrase("permis de conduire", "driving licence"), Phrase("visa", "visa")],
                [Phrase("Même avec une mauvaise photo, je reste utile pendant des années.", "Even with a bad photo, I stay useful for years."), Phrase("On vérifie ma date avant de réserver un vol à l’étranger.", "People check my expiry date before booking a flight abroad."), Phrase("Mes pages reçoivent parfois des tampons à la frontière.", "My pages sometimes get stamped at the border.")],
                "An ID card has an expiry date too. A passport has pages for stamps.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Le courant saute. Quel objet continue à mesurer le temps même sans lumière ni pile ?", "Blackout. Which still measures time without light or batteries?"),
                [Phrase("sablier", "hourglass"), Phrase("cadran solaire", "sundial"), Phrase("réveil sur secteur", "mains alarm clock")], "We tend to look for a light. Gravity keeps the sand moving in the dark."),
            tales: tale(Phrase("Une éclipse de Soleil a lieu à la pleine lune.", "A solar eclipse occurs at full moon."),
                Phrase("Une éclipse de Lune se produit au moment de la pleine lune.", "A lunar eclipse happens when the Moon is full."), "To cover the Sun, the Moon must pass between us and it. The tilt of its orbit prevents a monthly eclipse."),
            fox: PlayCard(Phrase("De quelle couleur est ta porte ?", "Name a paint colour."),
                [Phrase("rouge", "Red"), Phrase("jaune", "Yellow"), Phrase("vert", "Green"), Phrase("noir", "Black"), Phrase("violet", "Purple"), Phrase("bleu", "Blue")]),
            chase: chase([Phrase("miroir", "mirror"), Phrase("fenêtre", "window"), Phrase("écran", "screen"), Phrase("porte vitrée", "glass door")],
                [Phrase("À deux, on peut donner l’impression que le couloir est sans fin.", "Two of us can make a corridor seem endless."), Phrase("L’écriture sur ton tee-shirt change de sens devant moi.", "The writing on your T-shirt reverses in front of me."), Phrase("Au-dessus du lavabo, mon dos argenté empêche de voir à travers moi.", "Above the sink, my silver backing stops you seeing through me.")],
                "A window can reflect you. The silver backing makes the reflection the whole point.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Quel mot désigne une pâtisserie ou une lumière soudaine dans le ciel ?", "Which pastry shares a name with lightning?"),
                [Phrase("éclair", "Éclair"), Phrase("tarte", "tart"), Phrase("gaufre", "waffle")], "Un éclair au chocolat is a pastry. Un éclair also lights up a storm."),
            tales: tale(Phrase("La recette classique du chocolat blanc utilise de la poudre de cacao brun.", "Classic white chocolate is made using brown cocoa powder."),
                Phrase("Le beurre qui entre dans la fabrication du chocolat blanc vient du cacao.", "The butter used to make white chocolate comes from cocoa."), "Cocoa butter brings the fat without the dark cocoa solids. Milk powder can also be present."),
            fox: PlayCard(Phrase("Que commandes-tu à la boulangerie ?", "Name something you could buy at a bakery."),
                [Phrase("baguette", "Baguette"), Phrase("croissant", "Croissant"), Phrase("pain", "Bread"), Phrase("éclair", "Éclair"), Phrase("tarte", "Tart"), Phrase("gâteau", "Cake")]),
            chase: chase([Phrase("bougie", "candle"), Phrase("lampe", "lamp"), Phrase("glaçon", "ice cube"), Phrase("vase", "vase")],
                [Phrase("Au dîner, on me pose parfois au milieu des fleurs.", "At dinner I sometimes sit among the flowers."), Phrase("Plus la soirée avance, plus je perds de hauteur.", "The longer the evening goes on, the shorter I get."), Phrase("Souffle sur ma mèche avant que la cire ne coule.", "Blow out my wick before the wax drips.")],
                "An ice cube shrinks too. Wax feeds a candle’s wick.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Ta valise pèse trop lourd. Quelle astuce réduit le poids de la valise sans rien abandonner ?", "Your suitcase is overweight. Which trick lightens it without leaving anything behind?"),
                [Phrase("porter le manteau", "wear the coat"), Phrase("rouler le manteau", "roll the coat"), Phrase("plier le manteau", "fold the coat")], "Rolling saves space. Wearing the coat actually moves weight out of the bag."),
            tales: tale(Phrase("Si mardi est férié, je fais le pont avec le week-end précédent en posant le mercredi.", "If Tuesday is a holiday, I bridge it to the previous weekend by taking Wednesday off."),
                Phrase("Le jeudi est férié. Pour faire le pont jusqu’au week-end, je prends vendredi.", "Thursday is a holiday. To bridge it to the weekend I take Friday off."), "Put a day off between the holiday and the weekend. That little bridge is le pont."),
            fox: PlayCard(Phrase("Quel vêtement emportes-tu ?", "Name an item of clothing."),
                [Phrase("pull", "Jumper"), Phrase("chemise", "Shirt"), Phrase("robe", "Dress"), Phrase("jupe", "Skirt"), Phrase("pantalon", "Trousers"), Phrase("manteau", "Coat")]),
            chase: chase([Phrase("ascenseur", "lift"), Phrase("taxi", "taxi"), Phrase("navette", "shuttle"), Phrase("portier", "doorman")],
                [Phrase("Dans un hôtel, on m’attend parfois avec ses valises.", "At a hotel people sometimes wait for me with their bags."), Phrase("Mes portes se referment sans que tu les touches.", "My doors close without you touching them."), Phrase("Dans ma cabine, un bouton par étage.", "Inside my cabin there’s a button for each floor.")],
                "A shuttle has automatic doors too. The floor buttons give away the lift.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("L’imprimeur n’a que du bleu et du jaune. Quelle couleur peut-il obtenir en mélangeant ces peintures ?", "A printer has blue and yellow paint. Which colour can mixing them produce?"),
                [Phrase("vert", "green"), Phrase("violet", "purple"), Phrase("orange", "orange")], "Mixing paints is different from mixing coloured light. Try adding white to make vert clair."),
            tales: tale(Phrase("À dix nœuds, on parcourt seize kilomètres en une heure.", "At ten knots you cover sixteen kilometres in an hour."),
                Phrase("À vitesse constante, un bateau qui fait un nœud parcourt un mille marin en une heure.", "At a steady one knot, a boat covers one nautical mile in one hour."), "A nautical mile is 1.852 km. The knot measures speed, even though sailors use the same word for a knot in a rope."),
            fox: PlayCard(Phrase("Quel jour peut-on se voir ?", "Name a day of the week."),
                [Phrase("lundi", "Monday"), Phrase("mardi", "Tuesday"), Phrase("mercredi", "Wednesday"), Phrase("jeudi", "Thursday"), Phrase("vendredi", "Friday"), Phrase("samedi", "Saturday"), Phrase("dimanche", "Sunday")]),
            chase: chase([Phrase("photo", "photo"), Phrase("vidéo", "video"), Phrase("carte postale", "postcard"), Phrase("souvenir", "keepsake")],
                [Phrase("Un jour de vacances peut tenir dans ta poche grâce à moi.", "Thanks to me a day on holiday can fit in your pocket."), Phrase("Un geste au mauvais moment suffit pour créer du flou.", "Move at the wrong moment and I may turn out blurry."), Phrase("Un clic fige ton sourire sur une seule image.", "One click freezes your smile in a single image.")],
                "A video keeps the movement. A photo freezes one instant.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Le chef te demande de battre les blancs. Que lui passes-tu ?", "The chef wants to beat egg whites. What do you hand over?"),
                [Phrase("fouet", "whisk"), Phrase("passoire", "colander"), Phrase("râpe", "grater")], "Monter les blancs en neige means whipping egg whites into stiff peaks. Neige means snow."),
            tales: tale(Phrase("Les verres polarisés réduisent les reflets en bloquant les rayons ultraviolets.", "Polarised lenses cut glare by blocking ultraviolet rays."),
                Phrase("Sur des lunettes, le mot « verres » désigne aussi les lentilles en plastique.", "The French term “verres” also covers lenses made of plastic."), "Polarisation filters light by the direction it vibrates in. UV protection is a separate feature."),
            fox: PlayCard(Phrase("Que faut-il dans la cuisine ?", "Name a kitchen utensil."),
                [Phrase("fouet", "Whisk"), Phrase("râpe", "Grater"), Phrase("couteau", "Knife"), Phrase("passoire", "Colander"), Phrase("louche", "Ladle"), Phrase("cuillère", "Spoon")]),
            chase: chase([Phrase("éponge", "sponge"), Phrase("passoire", "colander"), Phrase("filet", "net"), Phrase("torchon", "tea towel")],
                [Phrase("Mes trous ne sont pas un défaut.", "My holes aren’t a defect."), Phrase("Plus je bois, plus je pèse.", "The more I drink, the heavier I get."), Phrase("Presse-moi au-dessus de l’évier pour vider mes petits pores.", "Squeeze me over the sink to empty my tiny pores.")],
                "A colander drains straight away. A sponge holds water until you squeeze it.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Tu dépasses la personne en deuxième position. Quelle place occupes-tu ?", "You overtake the runner in second place. What position are you in?"),
                [Phrase("deuxième", "second"), Phrase("première", "first"), Phrase("troisième", "third")], "You took the runner’s place. The leader is still ahead."),
            tales: tale(Phrase("À 40 partout, avec la règle de l’avantage, on peut gagner le jeu en un seul point.", "At deuce under advantage rules, you can win the game in just one point."),
                Phrase("Au tennis, on peut gagner le match avec moins de points que l’adversaire.", "In tennis you can win the match with fewer points than your opponent."), "At deuce the first point buys advantage. Points win games and games win sets, so a big margin in one set can go to waste."),
            fox: PlayCard(Phrase("Quel sport veux-tu essayer ?", "Name a sport to try."),
                [Phrase("natation", "Swimming"), Phrase("tennis", "Tennis"), Phrase("football", "Football"), Phrase("volley", "Volleyball"), Phrase("rugby", "Rugby"), Phrase("judo", "Judo")]),
            chase: chase([Phrase("crayon", "pencil"), Phrase("craie", "chalk"), Phrase("feutre", "felt-tip pen"), Phrase("stylo", "pen")],
                [Phrase("À l’école, une erreur de ma part se corrige facilement.", "At school a mistake I make is easy to fix."), Phrase("Pour retrouver ma pointe, je dois perdre un peu de bois.", "To get my point back I have to lose a little wood."), Phrase("Ma mine de graphite laisse un trait que la gomme efface.", "My graphite core leaves a line an eraser can remove.")],
                "A pen has a point too. Sharpening a pencil takes wood away.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Qui peut être à la fois une personne et un meuble de rangement ?", "Which can be a person and a writing cabinet?"),
                [Phrase("secrétaire", "secretary"), Phrase("médecin", "doctor"), Phrase("voisin", "neighbour")], "Un secrétaire can be a desk with compartments."),
            tales: tale(Phrase("La mention « texte intégral » garantit les illustrations d’origine.", "The label “texte intégral” guarantees the original illustrations."),
                Phrase("Un roman en poche peut avoir plus de pages que le grand format, à texte identique.", "A paperback can have more pages than a larger edition with the same text."), "A smaller page may hold fewer lines. The word intégral tells you the story is complete."),
            fox: PlayCard(Phrase("Que vois-tu sur ton bureau ?", "Name something on a desk."),
                [Phrase("livre", "Book"), Phrase("gomme", "Eraser"), Phrase("cahier", "Notebook"), Phrase("crayon", "Pencil"), Phrase("règle", "Ruler"), Phrase("stylo", "Pen")]),
            chase: chase([Phrase("boussole", "compass"), Phrase("carte", "map"), Phrase("téléphone", "phone"), Phrase("montre", "watch")],
                [Phrase("En randonnée, on me consulte quand le sentier disparaît.", "On a hike you check me when the trail disappears."), Phrase("Près d’un aimant, mes conseils deviennent suspects.", "Near a magnet, my advice becomes unreliable."), Phrase("Mon aiguille indique le nord magnétique.", "My needle points to magnetic north.")],
                "A map shows north. A compass needle moves to point towards it.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Un seul de ces cadeaux peut encore fleurir sans racines au départ. Lequel ?", "Which gift can bloom even if it starts with no roots?"),
                [Phrase("bulbe de tulipe", "tulip bulb"), Phrase("rose séchée", "dried rose"), Phrase("pétale pressé", "pressed petal")], "A dormant bulb stores enough energy to get growing again."),
            tales: tale(Phrase("Dans l’eau salée, l’œuf flotte grâce au sel déposé au fond.", "In salt water, an egg floats thanks to salt resting on the bottom."),
                Phrase("Un œuf qui coule dans l’eau douce peut flotter si on ajoute assez de sel.", "An egg that sinks in fresh water can float if enough salt is added."), "Dissolved salt increases the water’s density. The egg can float without getting lighter."),
            fox: PlayCard(Phrase("Quelle fleur offres-tu ?", "Name a flower to give someone."),
                [Phrase("rose", "Rose"), Phrase("tulipe", "Tulip"), Phrase("lys", "Lily"), Phrase("marguerite", "Daisy"), Phrase("jonquille", "Daffodil"), Phrase("tournesol", "Sunflower")]),
            chase: chase([Phrase("pop-corn", "popcorn"), Phrase("chips", "crisps"), Phrase("bonbon", "sweet"), Phrase("boisson gazeuse", "fizzy drink")],
                [Phrase("Dans la salle, on m’entend avant le début du film.", "In the auditorium you hear me before the film starts."), Phrase("À la cuisson, chaque grain fait un petit bond.", "When heated, each kernel makes a little jump."), Phrase("Dans mon seau, les grains de maïs ont éclaté en petits nuages blancs.", "In my bucket, corn kernels have burst into little white clouds.")],
                "Crisps make a racket too. The little jumps happen as corn pops.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Quel objet de bureau porte le nom d’un instrument de musique ?", "Which stationery item shares its name with a brass instrument?"),
                [Phrase("trombone", "paperclip"), Phrase("agrafe", "staple"), Phrase("gomme", "eraser")], "Un trombone can play jazz or hold your pages together."),
            tales: tale(Phrase("Un portrait devient un autoportrait quand le modèle choisit la pose.", "In portrait painting, a self-portrait is one where the sitter chooses the pose."),
                Phrase("En peinture, un bouquet dans un vase est un sujet classique de nature morte.", "In painting, flowers in a vase are a classic subject for a still life."), "The artist can paint a profile, a reflection or a disguise. What matters is who’s in the picture."),
            fox: PlayCard(Phrase("Quel métier veux-tu faire ?", "Name an occupation."),
                [Phrase("médecin", "Doctor"), Phrase("dentiste", "Dentist"), Phrase("pilote", "Pilot"), Phrase("journaliste", "Journalist"), Phrase("artiste", "Artist"), Phrase("fleuriste", "Florist")]),
            chase: chase([Phrase("timbre", "stamp"), Phrase("billet", "ticket"), Phrase("pièce", "coin"), Phrase("carte postale", "postcard")],
                [Phrase("On me choisit parfois pour mon dessin, parfois pour ma valeur.", "Sometimes I’m chosen for my design, sometimes for my value."), Phrase("Après usage, je porte souvent une marque avec une date.", "Once used, I often bear a dated mark."), Phrase("Collé dans le coin d’une enveloppe, je paie son voyage.", "Stuck in the corner of an envelope, I pay for its journey.")],
                "A ticket can be dated too. The stamp pays for the letter’s journey.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Tu entres par une porte sans poignée des deux côtés. Elle s’ouvre dès que tu approches. Quel détail l’explique ?", "No handles on either side. The door opens as you approach. What explains it?"),
                [Phrase("détecteur de mouvement", "motion sensor"), Phrase("judas", "peephole"), Phrase("paillasson ordinaire", "ordinary mat")], "A sensor sees you before you touch the door. Un judas is the tiny window you look through."),
            tales: tale(Phrase("Dans un ascenseur français, RDC indique le niveau sous la rue.", "In a French lift, RDC means one level below street level."),
                Phrase("En France, le premier étage est normalement au-dessus du rez-de-chaussée.", "In France, the first floor is normally above street level."), "A street entrance is usually at RDC. Look for −1 to go below it."),
            fox: PlayCard(Phrase("Quelle pièce veux-tu décorer ?", "Name a room in a house."),
                [Phrase("salon", "Living room"), Phrase("cuisine", "Kitchen"), Phrase("chambre", "Bedroom"), Phrase("bureau", "Study"), Phrase("entrée", "Hall"), Phrase("salle de bains", "Bathroom")]),
            chase: chase([Phrase("piano", "piano"), Phrase("orgue", "organ"), Phrase("batterie", "drum kit"), Phrase("synthétiseur", "synthesiser")],
                [Phrase("On s’assoit devant moi pour jouer.", "You sit in front of me to play."), Phrase("Les mains et les pieds participent au même morceau.", "Hands and feet both play a part in the same piece."), Phrase("Sous mon couvercle, de petits marteaux frappent des cordes.", "Under my lid little hammers strike strings.")],
                "An organ has pedals too. Inside a piano, hammers hit strings.")
        ),
        PlayPack(
            intruder: PlayCard(Phrase("Même pièce, même nuit. Au réveil, quel objet a changé de forme tout seul à 20 °C ?", "Same room overnight at 20 °C. Which object has changed shape by morning?"),
                [Phrase("glaçon", "ice cube"), Phrase("galet", "pebble"), Phrase("verre vide", "empty glass")], "Look for the puddle. Fondre means to melt. Un glaçon is an ice cube."),
            tales: tale(Phrase("Le cachet de la poste indique la date de livraison.", "The postmark on a letter shows the date of delivery."),
                Phrase("Sur une enveloppe française, le timbre se place en général en haut à droite.", "On a French envelope, the stamp normally goes at the top right."), "The mark is applied while the card is being processed for dispatch. It can’t tell you when it arrived."),
            fox: PlayCard(Phrase("Comment te réchauffes-tu ?", "Name a hot drink or soup."),
                [Phrase("thé", "Tea"), Phrase("café", "Coffee"), Phrase("chocolat chaud", "Hot chocolate"), Phrase("tisane", "Herbal tea"), Phrase("soupe", "Soup"), Phrase("bouillon", "Broth")]),
            chase: chase([Phrase("neige", "snow"), Phrase("brouillard", "fog"), Phrase("givre", "frost"), Phrase("pluie", "rain")],
                [Phrase("À mon arrivée, la ville semble parfois plus silencieuse.", "When I arrive, the city sometimes sounds quieter."), Phrase("Sur mon manteau blanc, les pas laissent une piste.", "On my white blanket, footsteps leave a trail."), Phrase("Mes flocons se tassent en boules dans tes moufles.", "My flakes pack into balls in your mittens.")],
                "Frost coats the ground. Snow gives you flakes to pack into a ball.")
        ),
    ]
}

// MARK: - Daily ledger

private enum TieChoice: String, Codable {
    case won, lost, kept
}

private struct PlayReceipt: Codable, Identifiable {
    let date: Date
    let marks: [Bool]
    let decision: TieChoice?
    var word: String?
    var help: String?
    var id: Date { date }
    var points: Int { marks.filter { $0 }.count }
    var score: String { "\(points)–\(marks.count - points)" }
    var winner: Bool { points > 3 || decision == .won }
    var loser: Bool { points < 3 || decision == .lost }
    var summary: String {
        switch decision {
        case .won: return "Won in French"
        case .lost: return "Lost in French"
        case .kept: return "Draw kept"
        case nil: return points == 3 ? "It’s a draw" : winner ? "Won" : "Lost"
        }
    }
}

private struct PlayMatch: Codable {
    let date: Date
    let pack: Int
    var recall: Bool
    let practice: Bool
    let foxLocks: [Int]
    let lastLocks: [Int]
    var q: Int
    var order: [Int] = []
    var marks: [Bool] = []
    var settled = false
    var tie: TieChoice?
    var showingAnswer = false
    var returningToResult = false
    var selected: Int?
    var hints = 1
    var peek = false
    var ideas = false
    var helped = false
    var draft = ""
    var validation = ""
    var sampleSeen = false
    var foxWord: String?
    var foxMethod: String?
    var first: Int?
    var chosen = ""
    var detail = ""

    init(day: Date, pack: Int, memory: Bool, solo: Int? = nil) {
        date = day
        self.pack = pack
        q = solo ?? 0
        recall = memory
        practice = solo != nil
        // Seal both games before any response. A peek always discloses the same first lock.
        let fox = PlayDeck.all[pack].fox
        foxLocks = Array(fox.options.indices.shuffled().prefix(2))
        lastLocks = Array(PlayDeck.last(pack).options.indices.shuffled().prefix(2))
        order = card.options.indices.shuffled()
    }

    var deck: PlayPack { PlayDeck.all[pack] }
    var number: Int { q + 1 }
    var title: String { roundNames[q] }
    var requiresWord: Bool { q == 2 || q == 4 }
    var points: Int { marks.filter { $0 }.count }
    var score: String { "\(points)–\(marks.count - points)" }
    var pending: Bool { marks.count == 6 && points == 3 && tie == nil }
    var receipt: PlayReceipt {
        PlayReceipt(date: date, marks: marks, decision: tie, word: recall ? foxWord : nil, help: recall ? foxMethod : nil)
    }
    var canPeek: Bool {
        guard !practice, (q == 2 || q == 4), first == nil else { return false }
        return marks.count >= q && marks[q - 1] && (q == 2 || hints <= 2)
    }
    var peekIndex: Int? {
        guard canPeek, peek else { return nil }
        return (q == 2 ? foxLocks : lastLocks).first
    }
    var sample: Bool { q == 5 && foxWord == nil }
    var feedbackTitle: String {
        if marks.last == true {
            return ["Nice catch!", "You spotted the bluff!", "You slipped past me!",
                    "You found it!", "Two words got through!", "You remembered!"][q]
        }
        switch q {
        case 2: return "Good French. I predicted that word!"
        case 4: return "Good French. A word was blocked."
        default: return "Here’s what happened"
        }
    }
    var ready: Bool {
        if showingAnswer || settled || (sample && !sampleSeen) { return false }
        return requiresWord ? !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty : selected != nil
    }
    var card: PlayCard {
        switch q {
        case 0: return deck.intruder
        case 1: return deck.tales
        case 2: return deck.fox
        case 3: return deck.chase
        case 4: return PlayDeck.last(pack)
        default:
            if let foxWord, let word = deck.fox.options.first(where: { $0.fr == foxWord }) {
                // Every option is a word this learner saw in the Outfox reveal.
                let locks = foxLocks.map { deck.fox.options[$0] }.filter { $0.fr != foxWord }
                return PlayCard(Phrase("Quel mot as-tu choisi ?", "Which word did you play in Outfox?"),
                                [word] + locks, "You played \(word.fr) in Outfox.")
            }
            return PlayCard(Phrase("Qu’a choisi Bulle ?", "Which drink did Bulle pick?"),
                            [Phrase("limonade", "Lemonade"), Phrase("thé", "Tea"), Phrase("eau", "Water")],
                            "On the practice card, Bulle chose limonade.")
        }
    }

    mutating func forget() {
        recall = false
        foxWord = nil
        foxMethod = nil
        if q == 5 && !showingAnswer {
            order = card.options.indices.shuffled()
            selected = nil
            sampleSeen = false
        }
        if showingAnswer && (q == 5 || q == 2) {
            chosen = ""
            detail = "Your result stays the same. Personal details are hidden."
        }
    }

    static func normal(_ raw: String) -> String {
        var s = raw.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "fr"))
            .replacingOccurrences(of: "’", with: "'")
            .trimmingCharacters(in: .whitespacesAndNewlines.union(.punctuationCharacters))
        for prefix in ["de l'", "de la ", "du ", "une ", "un ", "les ", "des ", "le ", "la ", "l'"] where s.hasPrefix(prefix) {
            s.removeFirst(prefix.count)
            break
        }
        return s.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    mutating func submit() {
        guard ready, marks.count < 6 else { return }
        let question = card
        let answer = requiresWord ? question.options.firstIndex(where: { Self.normal($0.fr) == Self.normal(draft) }) : selected
        guard let answer, question.options.indices.contains(answer) else {
            validation = "That word isn’t in this short list. Try another or show ideas."
            return
        }
        guard answer != first else { validation = "You already played that word. Try a different one."; return }
        guard answer != peekIndex else { validation = "That word is blocked. Try another."; return }
        let word = question.options[answer]
        var correct = answer == 0
        chosen = word.fr
        detail = question.why
        switch q {
        case 2:
            correct = !foxLocks.contains(answer)
            if recall {
                foxWord = word.fr
                foxMethod = peek ? "With a peek" : helped ? "With ideas" : "Typed"
            }
            detail = "The two predictions were \(question.options[foxLocks[0]].fr) and \(question.options[foxLocks[1]].fr)."
        case 4:
            guard let first else {
                self.first = answer
                selected = nil
                chosen = ""
                draft = ""
                validation = ""
                ideas = false
                return
            }
            correct = first != lastLocks[0] && answer != lastLocks[1]
            chosen = "\(question.options[first].fr) · \(word.fr)"
            let firstOutcome = first == lastLocks[0] ? "Blocked" : "Got through"
            let secondOutcome = answer == lastLocks[1] ? "Blocked" : "Got through"
            detail = "First turn · \(firstOutcome) (block: \(question.options[lastLocks[0]].fr))\nSecond turn · \(secondOutcome) (block: \(question.options[lastLocks[1]].fr))"
        default: break
        }
        marks.append(correct)
        draft = ""
        validation = ""
        selected = nil
        showingAnswer = true
    }

    mutating func advance() {
        guard showingAnswer, !practice else { return }
        showingAnswer = false
        if q < 5 { q += 1 }
        first = nil
        draft = ""
        chosen = ""
        detail = ""
        validation = ""
        selected = nil
        peek = false
        ideas = false
        helped = false
        order = card.options.indices.shuffled()
    }
}

// Value snapshot. Match and history internals stay private to Play.
struct PlayLedger: Codable, Sendable {
    fileprivate var daily: PlayMatch?
    fileprivate var history: [PlayReceipt] = []
    fileprivate var next = 0
}

@Observable final class PlayState: Codable {
    private var ledger = PlayLedger()
    fileprivate var solo: PlayMatch?
    private var arcadePack: Int = PlayDeck.days
    private var preview = false
    fileprivate var eligibleForReward: Bool { !preview && daily.map { Calendar.current.isDateInToday($0.date) } == true }
    fileprivate var demoOffer: Bool { preview && daily?.recall == true }

    var snapshot: PlayLedger { preview ? PlayLedger() : ledger }
    init() {}
    init(saved: PlayLedger) {
        ledger = saved
        newDay()
    }
    required convenience init(from decoder: Decoder) throws {
        self.init(saved: try PlayLedger(from: decoder))
    }
    func encode(to encoder: Encoder) throws {
        try snapshot.encode(to: encoder)
    }

    fileprivate var daily: PlayMatch? { ledger.daily }
    fileprivate var game: PlayMatch? { solo ?? daily }
    var active: Bool { daily != nil && !done }
    var done: Bool { daily?.settled == true }
    var round: Int { daily?.number ?? 1 }
    fileprivate var records: [PlayReceipt] {
        var entries = ledger.history
        if let daily, daily.marks.count == 6 && !daily.showingAnswer { entries.append(daily.receipt) }
        return entries.sorted { $0.date > $1.date }
    }
    fileprivate var week: [PlayReceipt] {
        var c = Calendar.current
        c.firstWeekday = 2
        guard let week = c.dateInterval(of: .weekOfYear, for: Date()) else { return [] }
        return records.filter { $0.date >= week.start && $0.date < week.end }
    }
    fileprivate var standings: String {
        "\(week.filter(\.winner).count)–\(week.filter(\.loser).count)"
    }
    fileprivate var weeklyRetry: Int? {
        let completed = week.filter { $0.decision != nil || $0.points != 3 }
        let misses = roundNames.indices.map { i in
            completed.filter { $0.marks.indices.contains(i) && !$0.marks[i] }.count
        }
        guard let most = misses.max(), most > 0 else { return nil }
        return misses.firstIndex(of: most)
    }
    func newDay() {
        guard let previous = daily, !Calendar.current.isDateInToday(previous.date) else { return }
        if previous.settled { ledger.history.append(previous.receipt) }
        ledger.daily = nil
    }
    func forget() {
        ledger.daily?.forget()
        for i in ledger.history.indices {
            ledger.history[i].word = nil
            ledger.history[i].help = nil
        }
    }

    fileprivate func begin(memory: Bool) {
        newDay()
        solo = nil
        if daily == nil {
            ledger.daily = PlayMatch(day: Date(), pack: ledger.next, memory: memory)
            ledger.next = (ledger.next + 1) % PlayDeck.days
        }
    }
    fileprivate func practise(_ q: Int, returning: Bool = false) {
        solo = PlayMatch(day: Date(), pack: arcadePack, memory: false, solo: q)
        solo?.returningToResult = returning
        arcadePack = arcadePack + 1 >= PlayDeck.all.count ? PlayDeck.days : arcadePack + 1
    }
    fileprivate func change(_ action: (inout PlayMatch) -> Void) {
        if solo != nil { action(&solo!) }
        else if ledger.daily != nil { action(&ledger.daily!) }
    }

    // An unresolved 3–3 never awards a match win. The French decision changes the
    // match result only. Six round points remain six, including in weekly history.
    fileprivate func settle(_ decision: TieChoice? = nil) -> Bool {
        guard solo == nil, let match = daily, !match.settled, match.marks.count == 6,
              !match.showingAnswer, match.pending == (decision != nil),
              Calendar.current.isDateInToday(match.date) else { return false }
        ledger.daily?.tie = decision
        ledger.daily?.settled = true
        return !preview
    }

    #if targetEnvironment(simulator) || TEMPO_QA
    func seed(_ route: String) {
        preview = !["play","arcade","rules"].contains(route)
        let n = Int(route.dropFirst())
        if route == "play" || route == "rules" || route == "arcade" { return }
        begin(memory: true)
        guard var m = daily else { return }
        if let n, (1...6).contains(n) {
            m.q = n - 1
            m.marks = Array([false,true,true,true,false].prefix(n - 1))
            if n == 6 { m.foxWord = m.deck.fox.options[m.foxLocks[0]].fr }
            m.order = m.card.options.indices.shuffled()
        } else if route == "reveal" {
            m.selected = 0
            m.submit()
        } else {
            m.q = 5
            m.marks = [true,false,true,true,false,!["tie","repair"].contains(route)]
            m.settled = m.points != 3
        }
        ledger.daily = m
    }
    #else
    func seed(_ route: String) {}
    #endif
}


// MARK: - Play navigation

struct PlayPage: View {
    let route: String
    @Environment(Tempo.self) private var app
    @Environment(\.dynamicTypeSize) private var textSize
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.tempoQuiet) private var muted
    private enum PlayFocus: Hashable { case prompt, entry, validation, feedback, result }
    @AccessibilityFocusState private var playFocus: PlayFocus?
    @FocusState private var entryFocus: Bool
    @State private var mode = ""
    @State private var postcard: ScrapPage?
    @State private var showMarks = false
    private var state: PlayState { app.play }
    private var buddy: String { app.buddy }
    private var quiet: Bool { muted || reduced }

    var body: some View {
        screen
            .environment(\.tempoQuiet, muted || postcard != nil)
            .navigationBarTitleDisplayMode(.inline)
            .sheet(item: $postcard) { item in
                NavigationStack {
                    postcardDetail(item)
                        .toolbar {
                            ToolbarItem(placement: .confirmationAction) {
                                Button("Done") { postcard = nil }
                            }
                        }
                }
                .presentationDetents([.height(460), .large])
                .presentationDragIndicator(.visible)
            }
            .onAppear {
                if route == "offer" { mode = "" }
            }
    }

    @ViewBuilder private var screen: some View {
        switch route {
        case "play": landing
        case "rules", "arcade": menu
        case "wins": weekly
        case "scrap": scrapbook
        case "offer": invitation
        case "repair":
            if let m = state.daily, m.pending { repair } else { expired }
        case "tie", "result":
            if let m = state.daily, m.marks.count == 6 { result(m) } else { expired }
        default:
            if let m = state.game, !m.settled {
                if m.showingAnswer {
                    reveal(m).id("reveal-\(m.number)")
                } else {
                    round(m).id("question-\(m.number)")
                }
            } else { expired }
        }
    }

    private var expired: some View {
        TempoPage {
            Hero("A fresh match", "Today’s six rounds are ready.", role: 2, mood: "hello")
            Primary("Back to Play") { app.root("play") }
        }
    }

    private var invitationTitle: String {
        guard let m = state.daily else { return "Daily match" }
        if m.settled { return "Match complete" }
        if m.pending && !m.showingAnswer { return "It’s a draw" }
        return m.title
    }

    private var landingAction: String {
        guard let m = state.daily else { return "Start daily match" }
        if m.settled { return "View result" }
        if m.showingAnswer { return "See round \(m.number)" }
        if m.pending { return "Decide the draw" }
        return "Resume round \(m.number)"
    }

    private var landing: some View {
        GeometryReader { viewport in
            let compact = viewport.size.height < 690 || viewport.size.width < 380
            landingContent(compact: compact)
        }
    }

    private func landingContent(compact: Bool) -> some View {
        TempoPage {
            HStack {
                PageTitle("Play", showProfile: false)
                Button { app.go("rules") } label: {
                    Image(systemName: "book")
                        .font(.headline).foregroundStyle(Color.tempoInk)
                        .frame(width: 44, height: 44)
                        .background(Color.tempoSoft, in: Circle())
                }
                .accessibilityLabel("How to play")
            }
            VStack(spacing: 6) {
                Trio(compact ? 208 : 262).padding(.top, compact ? 0 : 6).padding(.bottom, compact ? 0 : 7)
                Text(invitationTitle).font(.title.bold()).accessibilityAddTraits(.isHeader)
                if let m = state.daily {
                    let caption = m.settled ? m.receipt.summary : "Round \(m.number) of 6"
                    DetailNote("\(caption) · You \(m.score) \(buddy)")
                } else {
                    DetailNote("Six rounds against \(buddy)")
                }
            }.multilineTextAlignment(.center).frame(maxWidth: .infinity)
            Primary(landingAction, "gamecontroller") {
                state.begin(memory: app.memory)
                guard let m = state.daily else { return }
                app.persist()
                if m.showingAnswer { app.go("reveal") }
                else if m.settled || m.pending { app.go("result") }
                else { app.go("r\(m.number)") }
            }.accessibilityIdentifier("play.daily")
            SectionLabel("This week").padding(.top, 4)
            VStack(spacing: 10) {
                let played = state.week.count
                ActionRow(played == 0 ? "Match results" : "\(state.standings) in matches",
                          played == 0 ? "See your week and scrapbook" : "You and \(buddy)", "flag") { app.go("wins") }
                ActionRow("Arcade", "Play any round for fun", "arcade.stick.console", tone: 2) { app.go("arcade") }
            }
        }
    }

    private var menu: some View {
        TempoPage {
            if route == "rules" {
                Hero("One point per round", "Win four of six to take the match. At 3–3, keep the draw or try one free French reply.", role: 2, mood: "curious")
                DetailNote("Use Back to pause. You can resume today’s match from Play.")
                SectionLabel("Try a round in Arcade")
            } else {
                Hero("Arcade", "Practise any game. Your daily score stays the same.", role: 2, mood: "wink")
            }
            VStack(spacing: 10) {
                ForEach(roundNames.indices, id: \.self) { index in
                    let tips = ["Solve a word puzzle", "Spot the false claim", "Dodge two predictions",
                                "Solve a riddle in three clues", "Get two words past the blocks", "Remember Bulle’s sample card"]
                    let icons = ["puzzlepiece", "quote.bubble", "eye", "magnifyingglass", "rectangle.on.rectangle", "bubble.left.and.bubble.right"]
                    ActionRow(roundNames[index], tips[index], icons[index], tone: index % 3) {
                        state.practise(index)
                        app.go("r\(index + 1)")
                    }
                }
            }
        }.navigationTitle(route == "rules" ? "How to play" : "Play")
    }

    private var weekly: some View {
        TempoPage {
            Hero(state.standings, "Match wins · You and \(buddy)", role: 2, mood: "proud")
            if state.week.isEmpty {
                DetailNote("Finish six rounds to see your first result this week. A draw adds no wins.")
                Primary("Go to Play", "gamecontroller") { app.root("play") }
            } else {
                ForEach(state.week) { item in
                    let day = item.date.formatted(.dateTime.weekday(.wide))
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(day).font(.headline)
                            DetailNote(item.summary)
                        }
                        Spacer()
                        Text(item.score).font(.title2.bold()).monospacedDigit()
                    }.frame(minHeight: 56)
                     .accessibilityElement(children: .combine)
                    Divider()
                }
                if state.week.contains(where: { $0.points == 3 }) {
                    DetailNote("The six-round score stays 3–3. A French tie-break decides only the match.")
                }
                if let i = state.weeklyRetry {
                    ActionRow("Try \(roundNames[i]) again", retryCaption(i), "arrow.counterclockwise", tone: 2) {
                        state.practise(i, returning: true)
                        app.go("r\(i + 1)")
                    }
                }
            }
            ActionRow("Scrapbook", "Revisit a discovery", "book", tone: 1) { app.go("scrap") }
        }.navigationTitle("This week")
    }

    private func retryCaption(_ round: Int) -> String {
        round == 5 ? "Recall Bulle’s sample card · Unranked" : "New question · Unranked"
    }

    // MARK: - Playing and feedback

    private func header(_ m: PlayMatch) -> some View {
        VStack(spacing: 10) {
            if m.practice {
                DetailNote("Arcade · Unranked")
            } else {
                let layout = textSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4))
                    : AnyLayout(HStackLayout())
                layout {
                    Text("Daily match · \(m.number) of 6")
                    if !textSize.isAccessibilitySize { Spacer() }
                    Text("You \(m.score) \(buddy)").monospacedDigit()
                        .accessibilityLabel("You: \(m.points), \(buddy): \(m.marks.count - m.points)")
                }.font(.subheadline.weight(.medium)).frame(maxWidth: .infinity, alignment: .leading)
                HStack(spacing: 4) {
                    ForEach(0..<6, id: \.self) { i in
                        let revealed = i < m.marks.count
                        let colour = revealed ? (m.marks[i] ? Color.pen(0) : Color.pen(2)) : i == m.q ? Color.tempoInk : Color.tempoSoft
                        Capsule().fill(colour).frame(height: 5)
                    }
                }.accessibilityHidden(true)
            }
        }.frame(maxWidth: .infinity)
    }

    private func round(_ m: PlayMatch) -> some View {
        ScrollViewReader { proxy in
            GeometryReader { port in
                roundPage(m,compact:port.size.height < 660)
            }
                .onChange(of:m.ideas) { _, visible in
                    guard visible, m.requiresWord else { return }
                    // Keep the input and the beginning of the hand together, above the lock button.
                    withAnimation(quiet ? nil : .snappy(duration:0.24)) {
                        proxy.scrollTo("play.support",anchor:UnitPoint(x:0.5,y:0.18))
                    }
                }
        }
    }

    private func roundPage(_ m: PlayMatch,compact:Bool) -> some View {
        let card = m.card
        return TempoPage(spacing:compact ? 10 : 18) {
            header(m)
            VStack(spacing: compact ? 5 : 8) {
                if !entryFocus && !textSize.isAccessibilitySize { Pal(0, "rest", compact ? 45 : 66) }
                Text(card.brief.fr).font(.title3.bold())
                    .environment(\.locale, Locale(identifier: "fr_FR"))
                    .accessibilityAddTraits(.isHeader)
                    .accessibilityFocused($playFocus, equals: .prompt)
                DetailNote(card.brief.en)
            }.multilineTextAlignment(.center).frame(maxWidth: .infinity)
            if m.q == 3 { clueList(m) }
            if m.requiresWord { wordEntry(m) }
            if m.sample {
                if !m.sampleSeen {
                    Button {
                        state.change { $0.sampleSeen = true }
                        app.persist()
                        playFocus = .prompt
                    } label: {
                        VStack(spacing: 8) {
                            DetailNote("Sample card")
                            Text("Bulle · limonade").font(.title3.bold())
                            Text("Hide and answer").font(.subheadline.bold())
                        }.padding(18).frame(maxWidth: .infinity)
                         .background(Color.tempoTint(1), in: RoundedRectangle(cornerRadius: 20))
                    }.buttonStyle(TempoPress())
                } else {
                    DetailNote("Recall Bulle’s sample card.")
                }
            }
            if (!m.requiresWord || m.ideas) && (!m.sample || m.sampleSeen) {
                VStack(spacing: 9) {
                    ForEach(m.order, id: \.self) { i in
                        if card.options.indices.contains(i) { option(m, i, card.options[i]) }
                    }
                }
            }
        }
        .navigationTitle(m.title)
        .safeAreaInset(edge: .bottom) {
            footer {
                Primary(m.q == 4 ? m.first == nil ? "Play first word" : "Play second word" : "Lock in answer") {
                    submit(m)
                }.disabled(!m.ready).accessibilityIdentifier("play.lock")
            }
        }
        .onAppear { playFocus = .prompt }
        .onDisappear { app.persist() }
    }

    private func footer<V: View>(@ViewBuilder content: () -> V) -> some View {
        VStack(spacing: 8, content: content)
            .frame(maxWidth: 540).padding(.horizontal, 22).padding(.vertical, 10)
            .frame(maxWidth: .infinity).background(Color.tempoPaper)
    }

    private func clueList(_ m: PlayMatch) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(0..<min(m.hints, m.card.clues.count), id: \.self) { i in
                let clue = m.card.clues[i]
                HStack(alignment: .top, spacing: 12) {
                    Text("\(i + 1)").font(.caption.bold()).foregroundStyle(Color.pen(0))
                        .frame(width: 26, height: 26).background(Color.tempoTint(0), in: Circle())
                    VStack(alignment: .leading, spacing: 3) {
                        Text(clue.fr).font(.body.weight(.medium))
                        DetailNote(clue.en)
                    }
                }
            }
            if m.hints < 3 {
                Button("Show next clue") {
                    withAnimation(quiet ? nil : .snappy(duration: 0.23)) {
                        state.change { $0.hints = min(3, $0.hints + 1) }
                    }
                    app.persist()
                }.buttonStyle(.bordered).buttonBorderShape(.capsule).controlSize(.large)
            }
        }
    }

    private func wordEntry(_ m: PlayMatch) -> some View {
        let blocked = m.peekIndex.map { m.card.options[$0].fr }
        let group = m.q == 4 ? lastCategory(m) : "Avoid two hidden predictions."
        return VStack(alignment: .leading, spacing: 10) {
            if let first = m.first {
                Text("First word · \(m.card.options[first].fr)").font(.headline)
                DetailNote("One more. Avoid the second block.")
            } else { DetailNote(group) }
            TextField("Your word in French", text: Binding(get: { state.game?.draft ?? "" }, set: { text in
                state.change { g in
                    let update = String(text.prefix(64))
                    guard update != g.draft, !g.showingAnswer else { return }
                    g.draft = update
                    g.selected = nil
                    g.validation = ""
                }
            }))
            .autocorrectionDisabled()
            .textInputAutocapitalization(.never)
            .submitLabel(.go)
            .focused($entryFocus)
            .accessibilityFocused($playFocus, equals: .entry)
            .onSubmit { if state.game?.ready == true { submit(m) } }
            .onChange(of: m.validation) { _, message in
                if !message.isEmpty { playFocus = .validation }
            }
            .onChange(of: m.first) { _, word in
                if word != nil { playFocus = .entry }
            }
            .accessibilityIdentifier("play.word")
            .padding(.horizontal, 16).frame(minHeight: 54)
            .background(Color.tempoSoft, in: RoundedRectangle(cornerRadius: 16))
            if !m.validation.isEmpty {
                Label(m.validation, systemImage: "info.circle")
                    .font(.subheadline.weight(.medium)).foregroundStyle(Color.tempoAccent)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityFocused($playFocus, equals: .validation)
            }
            if let blocked {
                Label("Blocked · \(blocked)", systemImage: "eye").font(.subheadline.bold())
            }
            ViewThatFits(in: .horizontal) {
                HStack { support(m) }
                VStack(alignment: .leading) { support(m) }
            }.id("play.support")
        }
    }

    private func lastCategory(_ m: PlayMatch) -> String {
        if m.pack == 0 { return "One block per turn. Get both words through to win." }
        let bank = m.pack == PlayDeck.days ? PlayDeck.all.count - 1 : m.pack - 1
        let groups = ["Drinks", "Transport", "Instruments", "Pocket items", "Fruit", "Picnic snacks", "Meeting places",
                      "Garden animals", "Colours", "Pastries and bread", "Clothing", "Days of the week", "Kitchen utensils",
                      "Sports", "Desk items", "Flowers", "Jobs", "Rooms", "Hot drinks and soups"]
        return "\(groups[bank]) · Avoid one block per turn."
    }

    @ViewBuilder private func support(_ m: PlayMatch) -> some View {
        Button(m.ideas ? "Hide ideas" : "Show ideas") {
            entryFocus = false
            withAnimation(quiet ? nil : .snappy(duration: 0.2)) {
                state.change { game in
                    game.ideas.toggle()
                    game.helped = true
                    if game.ideas { game.validation = "" }
                }
            }
        }.buttonStyle(.bordered).buttonBorderShape(.capsule).controlSize(.large)
        if m.canPeek && !m.peek {
            Button("Use peek", systemImage: "eye") {
                entryFocus = false
                state.change { g in
                    g.peek = true
                    if g.selected == g.peekIndex { g.selected = nil; g.draft = "" }
                }
                app.persist()
            }.buttonStyle(.bordered).buttonBorderShape(.capsule).controlSize(.large)
        }
    }

    private func option(_ m: PlayMatch, _ i: Int, _ answer: Phrase) -> some View {
        let selected = m.selected == i
        let unavailable = m.first == i || m.peekIndex == i
        let translation = m.first == i ? "Already played" : m.peekIndex == i ? "Blocked" : answer.en
        return Button {
            entryFocus = false
            state.change { g in
                g.validation = ""
                g.selected = i
                if g.requiresWord { g.draft = answer.fr }
            }
        } label: {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(answer.fr).font(.body.weight(.semibold))
                        .environment(\.locale, Locale(identifier: "fr_FR"))
                    DetailNote(translation)
                }.fixedSize(horizontal: false, vertical: true).multilineTextAlignment(.leading)
                Spacer(minLength: 4)
                Image(systemName: unavailable ? "lock" : selected ? "checkmark.circle.fill" : "circle")
                    .font(.title3).foregroundStyle(selected ? Color.tempoAccent : .tempoDetail)
                    .accessibilityHidden(true)
            }.padding(14).frame(maxWidth: .infinity, minHeight: 64)
                .background(selected ? Color.tempoTint(0) : Color.tempoSoft, in: RoundedRectangle(cornerRadius: 18))
                .contentShape(Rectangle())
        }.buttonStyle(TempoPress())
            .disabled(unavailable)
            .accessibilityAddTraits(selected ? .isSelected : [])
            .sensoryFeedback(.selection, trigger: selected) { _, value in value && !quiet }
    }

    private func submit(_ m: PlayMatch) {
        guard app.route == route, state.game?.q == m.q, state.game?.showingAnswer == false else { return }
        state.change { $0.submit() }
        app.persist()
        guard state.game?.showingAnswer == true else { return }
        entryFocus = false
        if !m.practice && m.q == 0 && state.eligibleForReward { app.award("play") }
        if app.route == route { app.replace("reveal") }
    }


    private func reveal(_ m: PlayMatch) -> some View {
        let ok = m.marks.last == true
        let outcome = m.practice ? (ok ? "Round won" : "Round missed") : (ok ? "Point for you" : "Point for \(buddy)")
        let exit = m.returningToResult ? "Back to match results" : "Back to round list"
        let next = m.q == 5 ? "See your result" : "Next · \(roundNames[m.q + 1])"
        return TempoPage {
            header(m)
            VStack(spacing: 6) {
                Text(m.feedbackTitle).font(.title2.bold()).accessibilityAddTraits(.isHeader)
                Text(outcome).font(.headline)
            }.multilineTextAlignment(.center).frame(maxWidth: .infinity)
                .accessibilityElement(children: .combine)
                .accessibilityFocused($playFocus, equals: .feedback)
            if !m.chosen.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    DetailNote(m.q == 4 ? "Your words" : "Your answer")
                    Text(m.chosen).font(.headline).environment(\.locale, Locale(identifier: "fr_FR"))
                    if !ok && !m.requiresWord && !m.card.options.isEmpty {
                        DetailNote(m.q == 1 ? "The false claim" : "The answer")
                        Text(m.card.options[0].fr).font(.headline)
                            .environment(\.locale, Locale(identifier: "fr_FR"))
                    }
                }.frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16).background(Color.tempoTint(ok ? 2 : 1), in: RoundedRectangle(cornerRadius: 20))
            }
            if !m.detail.isEmpty { DetailNote(m.detail) }
            if !m.practice && ok && (m.q == 1 || (m.q == 3 && m.hints <= 2)) {
                Label(m.q == 1 ? "Peek earned for Outfox" : "Peek earned for Last Word", systemImage: "eye")
                    .font(.headline).foregroundStyle(Color.tempoAccent)
            }
            if m.practice { DetailNote("Your daily score hasn’t changed.") }
            let mood = ok ? "yay" : "care"
            let size: CGFloat = textSize.isAccessibilitySize ? 44 : 66
            Group {
                if !m.practice && m.q == 0 {
                    EarnedMoment(role: 0, mood: mood, size: size)
                } else {
                    Pal(0, mood, size).frame(maxWidth: .infinity)
                }
            }.environment(\.tempoQuiet, true)
        }
        .navigationTitle(m.title)
        .onAppear { playFocus = .feedback }
        .safeAreaInset(edge: .bottom) {
            footer {
                Primary(m.practice ? exit : next, "arrow.right") {
                    guard app.route == "reveal", state.game?.showingAnswer == true else { return }
                    if m.practice {
                        state.solo = nil
                        app.back()
                    } else {
                        state.change { $0.advance() }
                        if m.q < 5 {
                            app.replace("r\(m.number + 1)")
                        } else {
                            if state.settle() { app.award("play") }
                            if app.route == "reveal" { app.replace("result") }
                        }
                        app.persist()
                    }
                }.accessibilityIdentifier("play.advance")
            }
        }
    }

    private func result(_ m: PlayMatch) -> some View {
        let caption = m.points == 3 ? m.receipt.summary : m.points > 3 ? "You won today’s match." : "\(buddy) won today."
        return TempoPage {
            VStack(spacing: 8) {
                Pal(0, m.receipt.winner ? "yay" : "rest", 118)
                DetailNote("You  ·  \(buddy)")
                Text(m.score).font(.system(.largeTitle, design: .rounded, weight: .bold)).monospacedDigit()
                    .accessibilityLabel("You: \(m.points), \(buddy): \(m.marks.count - m.points)")
                Text(caption).font(.headline)
            }.multilineTextAlignment(.center).frame(maxWidth: .infinity)
                .accessibilityElement(children: .combine)
                .accessibilityFocused($playFocus, equals: .result)
            if m.pending {
                DetailNote("One French reply can decide the match. Your six-round score stays 3–3.")
                Primary("Play one tie-break") { app.go("repair") }
                TempoLink("Keep the draw") { decide(.kept) }
            } else {
                Primary("Try a short conversation", "waveform") { app.go("offer") }
                if let miss = m.marks.firstIndex(of: false) {
                    ActionRow("Retry \(roundNames[miss])", retryCaption(miss), "arrow.counterclockwise", tone: 1) {
                        state.practise(miss, returning: true)
                        app.go("r\(miss + 1)")
                    }
                }
                ActionRow("This week", "\(state.standings) in matches", "flag", tone: 2) { app.go("wins") }
            }
            DisclosureGroup("Round by round", isExpanded: $showMarks) {
                ForEach(m.marks.indices, id: \.self) { i in
                    HStack {
                        Text(roundNames[i]).font(.body)
                        Spacer()
                        Text(m.marks[i] ? "You" : buddy).font(.subheadline.bold())
                    }.padding(.vertical, 6)
                }
            }.font(.headline)
            TempoLink("Back to Play") { app.root("play") }
        }
        .navigationTitle("Daily result")
        .onChange(of: m.pending, initial: true) { _, _ in playFocus = .result }
    }

    private func decide(_ choice: TieChoice) {
        guard state.daily?.pending == true else { return }
        if state.settle(choice) { app.award("play") }
        app.persist()
        if route == "repair" { app.back() }
    }

    private var repair: some View {
        TempoPage {
            Hero("À emporter ?", "To go? You want to stay here.", mood: "listen")
            ActionRow("Oui, à emporter.", "Yes, to go.", "bubble.left") { decide(.lost) }
            ActionRow("Non, sur place.", "No, for here.", "bubble.left") { decide(.won) }
            TempoLink("Keep the draw") { decide(.kept) }
        }.navigationTitle("Tie-break · 3–3")
    }

    // MARK: - Separate optional Speak session

    private var invitationScene: Int {
        guard let m = state.daily, m.recall, m.settled else { return 0 }
        let scenes = [0,1,3,1,4,2,4,3,6,2,1,5,4,5]
        return scenes.indices.contains(m.pack) ? scenes[m.pack] : 0
    }

    private var practicePrompt: String {
        guard canJoin, let m = state.daily, let word = m.foxWord else {
            return lessons[invitationScene].task + "."
        }
        if m.pack == 0 { return "You played « \(word) ». Try ordering it at the café." }
        let prompts = [
            "", "At the station, ask for a ticket.", "The concert’s over. Stay for dinner?",
            "Your bag is packed. Ask for a ticket.", "Fruit on the menu? Ask for a table.",
            "Add a pastry to the picnic.", "Meeting friends? Book a table.",
            "After a walk in the garden, a friend invites you to dinner.",
            "You’ve chosen the paint. How many rooms do you need?", "Try ordering it at the bakery.",
            "Suitcase packed? Ask for a ticket.", "Set a time for the meeting.",
            "Take a night off from cooking. Ask for a table.", "Arrange to meet after the game."
        ]
        guard prompts.indices.contains(m.pack) else { return lessons[invitationScene].task }
        return "You played « \(word) ». \(prompts[m.pack])"
    }

    private var canJoin: Bool {
        guard let m = state.daily, m.settled, m.recall,
              Calendar.current.isDateInToday(m.date) else { return false }
        return app.memory || state.demoOffer
    }

    private var invitation: some View {
        TempoPage {
            Hero(invitationScene == 0 ? "Take it to the café" : lessons[invitationScene].title, practicePrompt, mood: "listen", size: 86)
            DetailNote("This rehearsal uses a basic French reply. Your plan and match score stay the same.")
            if canJoin {
                SectionLabel("How would you like to practise?")
                ForEach(["Voice", "Text"], id: \.self) { option in
                    Button { mode = option } label: {
                        HStack {
                            Label(option, systemImage: option == "Voice" ? "mic" : "keyboard")
                            Spacer()
                            Image(systemName: mode == option ? "checkmark.circle.fill" : "circle")
                        }
                        .padding(16).frame(maxWidth: .infinity, minHeight: 54)
                        .background(mode == option ? Color.tempoTint(0) : Color.tempoSoft, in: RoundedRectangle(cornerRadius: 18))
                        .contentShape(Rectangle())
                    }.buttonStyle(TempoPress()).accessibilityAddTraits(mode == option ? .isSelected : [])
                }
                DetailNote("Voice and text are available in this free rehearsal.")
                Primary(mode.isEmpty ? "Choose a mode" : "Join by \(mode.lowercased())") {
                    enterTutor(local: false)
                }.disabled(mode.isEmpty)
                TempoLink("Type offline") { enterTutor(local: true) }
            } else {
                Primary("Type offline", "keyboard") { enterTutor(local: true) }
            }
        }.navigationTitle("Speak")
    }

    private func enterTutor(local: Bool) {
        guard local || (canJoin && !mode.isEmpty) else { mode = ""; return }
        let typing = local || mode == "Text"
        mode = ""
        let scene = invitationScene
        app.speech.assisted = false
        app.start(typing: typing,offlineRehearsal:local)
        guard app.route == (typing ? "typing" : "room") else { return }
        app.speech.playScene = scene
        app.speech.local = local
    }

    // MARK: - Discoveries

    private struct ScrapPage: Identifiable {
        let id: String
        let role: Int
        let word: String
        let source: String
        let lesson: Int?
    }

    private var postcards: [ScrapPage] {
        let personal: [ScrapPage] = app.memory ? state.records.compactMap { receipt in
            guard let word = receipt.word, let source = receipt.help else { return nil }
            let day = receipt.date.formatted(.dateTime.month(.abbreviated).day().year())
            return ScrapPage(id: "play-\(day)", role: 0, word: word, source: "Outfox · \(day) · \(source)", lesson: nil)
        } : []
        if !personal.isEmpty { return personal }
        return [0,1,4,2].enumerated().map { i, n in
            ScrapPage(id: "sample-\(i)", role: i % 3, word: lessons[n].title, source: lessons[n].task, lesson: n)
        }
    }

    private var scrapbook: some View {
        TempoPage {
            Hero("Scrapbook", postcards.first?.lesson == nil ? "Your Outfox discoveries" : "Sample postcards", role: 2, mood: "proud")
            LazyVGrid(columns: [GridItem(.adaptive(minimum: textSize.isAccessibilitySize ? 260 : 135), spacing: 12)], spacing: 12) {
                ForEach(postcards) { card in
                    Button { postcard = card } label: {
                        VStack(alignment: .leading, spacing: 8) {
                            Pal(card.role, "rest", 58)
                            Text(card.word).font(.headline)
                            DetailNote(card.source)
                        }.multilineTextAlignment(.leading)
                            .frame(maxWidth: .infinity, minHeight: 136, alignment: .leading)
                            .padding(14).background(Color.tempoTint(card.role), in: RoundedRectangle(cornerRadius: 22))
                    }.buttonStyle(TempoPress())
                }
            }
        }.navigationTitle("Play")
    }

    private func postcardDetail(_ item: ScrapPage) -> some View {
        TempoPage {
            Hero(item.word, item.lesson == nil ? item.source : "Sample postcard · " + item.source, role: item.role, mood: "wink")
            if let i = item.lesson {
                let line = lessons[i]
                ActionRow(line.answer, line.gloss, "speaker.wave.2") { app.listen(line.answerClip) }
            } else {
                let found = PlayDeck.all.lazy.compactMap { $0.fox.options.first(where: { $0.fr == item.word }) }.first
                if let phrase = found {
                    Text(phrase.en).font(.title2.bold()).frame(maxWidth: .infinity)
                    DetailNote("You played this in round three. Even a predicted answer counts as a discovery.")
                }
            }
        }.navigationTitle("Postcard").navigationBarTitleDisplayMode(.inline)
    }
}
