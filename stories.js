// What people on the trail say: [who, Nepali, English].
// a is the storyteller of a pair, b the friend, you the player. {goal} is where this trek leads.
export const goals={
 classic:['बेसक्याम्प','base camp'],south:['बेसक्याम्प','base camp'],
 north:['उत्तर अन्नपूर्ण बेसक्याम्प','the north base camp'],tilicho:['तिलिचो ताल','Tilicho Lake'],
 ebc:['सगरमाथा बेसक्याम्प','Everest Base Camp'],mardi:['मर्दी हिमाल बेसक्याम्प','Mardi Himal Base Camp'],manaslu:['लार्के पास','Larke Pass'],phoksundo:['फोक्सुण्डो ताल','Phoksundo Lake'],langtang:['क्यान्जिन गुम्बा','Kyanjin Gompa']
}
// Going the same way: they ask to walk along.
export const join={
 friends:[[['b','नमस्ते दाइ! एक्लै हिँड्नुभएको?','Hello! Are you walking alone?'],['you','नमस्ते! हो, {goal}सम्म जाने।','Hello! Yes, I am going to {goal}.'],['a','हामी पनि उतै हो। सँगै हिँडौँ न!','So are we. Let us walk together!']]],
 porters:[[['b','नमस्ते! कतासम्म जाने?','Hello! How far are you going?'],['you','नमस्ते! {goal}सम्म।','Hello! To {goal}.'],['a','त्यसो भए बाटो एउटै रहेछ। बिस्तारै जाऊँ है।','Then we share the road. Let us go slowly.']]],
 elders:[[['a','नमस्ते बाबु! कता हिँडेको?','Hello, my child! Where are you off to?'],['you','नमस्ते बाजे! {goal}सम्म।','Hello, grandfather! To {goal}.'],['a','ए, हामी पनि त्यतै। बाटोमा एउटा कथा सुनाउँला।','Ah, so are we. I will tell you a story on the way.'],['b','बाजेको कथा कहिल्यै सकिँदैन है!','Grandfather’s stories never end, be warned!']]]
}
// Coming the other way: a greeting in passing.
export const pass={
 friends:[
  [['b','नमस्ते दाइ! माथि जानुहुँदै?','Hello! On your way up?'],['you','नमस्ते! हो, {goal}सम्म।','Hello! Yes, to {goal}.'],['a','एकदमै राम्रो छ! बिस्तारै जानुहोस् है।','It is really beautiful! Take it slowly.']],
  [['a','नमस्ते, नमस्ते! बाटो कस्तो छ?','Hello, hello! How is the trail?'],['you','नमस्ते! बाटो राम्रै छ।','Hello! The trail is good.'],['b','धन्यवाद! शुभ यात्रा!','Thank you! Have a good trip!']]],
 porters:[
  [['a','नमस्ते बाबु! बाटो छोडिदिनुस् है, भारी छ।','Hello! Please give me some room, the load is heavy.'],['you','नमस्ते दाइ! हुन्छ, बिस्तारै जानुस्।','Hello, brother! Of course, go easy.'],['b','पानी प्रशस्त पिउनुहोस्, उचाइमा हतार नगर्नुहोस्।','Drink plenty of water and never hurry at altitude.']],
  [['b','नमस्ते! {goal} जाने हो?','Hello! Going to {goal}?'],['you','नमस्ते! हो, कति टाढा छ?','Hello! Yes, how far is it?'],['a','आधा घण्टा जति। तर नेपाली आधा घण्टा!','About half an hour. But a Nepali half hour!']]],
 elders:[
  [['a','नमस्ते बाबु! थाकेनौ?','Hello, my child! Not tired yet?'],['you','नमस्ते बाजे! अलिअलि थाकियो।','Hello, grandfather! A little.'],['a','म त तिम्रो उमेरमा खाली खुट्टा हिँड्थेँ!','At your age I used to walk this barefoot!'],['b','बाजे सधैँ यस्तै भन्नुहुन्छ!','Grandfather always says that!']],
  [['b','नमस्ते! {goal} जानुहुँदै?','Hello! Going to {goal}?'],['you','नमस्ते! हो।','Hello! Yes.'],['a','हिमालले बोलाएपछि मात्र मान्छे पुग्छ। राम्रोसँग जाऊ।','One arrives only when the mountain calls. Go well.']]]
}
export const again=[
 [['b','नमस्ते! फेरि भेटियो है!','Hello! We meet again!'],['you','नमस्ते! संसार सानो रहेछ।','Hello! It is a small world.']],
 [['a','ओहो, फेरि तपाईँ! कस्तो छ?','Oh, you again! How are you?'],['you','ठिकै छ, धन्यवाद!','I am fine, thank you!']]
]
// Two parties meet each other. a speaks for the first, b for the second.
export const meet=[
 [['a','नमस्ते! कहाँबाट आउनुभएको?','Hello! Where are you coming from?'],['b','नमस्ते! माथिबाट झरेको। तपाईँहरू?','Hello! Down from above. And you?'],['a','हामी भर्खर उकालो लाग्दै छौँ।','We are just starting the climb.'],['b','ल, बिस्तारै जानुहोस् है!','Well then, go slowly!']],
 [['a','नमस्ते! चिया खाने ठाउँ कति टाढा छ?','Hello! How far is the next tea house?'],['b','नमस्ते! त्यो डाँडा काटेपछि आइहाल्छ।','Hello! It is right after that hill.'],['a','हिजो पनि त्यसै भन्नुभएको थियो!','They told us that yesterday too!']],
 [['a','नमस्ते, सन्चै हुनुहुन्छ?','Hello, are you well?'],['b','सन्चै! घुँडा मात्र अलि दुखेको।','Very well! Only the knees hurt a little.'],['a','ओरालोमा घुँडा, उकालोमा सास!','Knees on the way down, breath on the way up!']]
]
export const leave=[
 [['a','ल त, हामी लाग्यौँ। शुभ यात्रा!','Well, we are off. Have a good trip!'],['you','शुभ यात्रा!','Have a good trip!']],
 [['b','हामी अगाडि बढ्छौँ है। भेटौँला!','We will go on ahead. See you!'],['you','हुन्छ, भेटौँला!','All right, see you!']]
]
export const behind=[[['b','बिस्तारै जानुहोस् है! भेटौँला!','Go slowly! See you later!']],[['a','कस्तो छिटो! हामी आउँदै गर्छौँ।','So fast! We will come along slowly.']]]

// Stories for places.
export const places={
 everest:[
  [['a','हेर, त्यो सगरमाथा! आठ हजार आठ सय अठचालीस मिटर।','Look, that is Sagarmatha, Everest! Eight thousand eight hundred and forty-eight metres.'],['b','यहाँबाट त सानो देखिन्छ!','It looks small from here!'],['a','ठूला मानिस जस्तै। टाढा बसेर चुपचाप हेर्छ।','Like great people. It sits far back and watches quietly.']],
  [['b','आइपुग्यौँ! यति धेरै पाल!','We are here! So many tents!'],['a','सन् उन्नाइस सय त्रिपन्नमा तेन्जिङ र हिलारी यही बाटो गएका थिए।','In nineteen fifty-three Tenzing and Hillary went this way.'],['b','हामी भने यहीँबाट फर्किने, है?','But we turn back here, right?'],['a','हो। चिया खाएर!','Yes. After tea!']]],
 namche:[
  [['a','नाम्चे बजार, शेर्पाहरूको राजधानी।','Namche Bazaar, the capital of the Sherpas.'],['b','शनिबार हाट लाग्छ, हैन?','There is a market on Saturdays, right?'],['a','लाग्छ। पहिले तिब्बतबाट नुन बोकेर व्यापारी आउँथे।','Yes. Long ago traders came from Tibet with salt.']]],
 tengboche:[
  [['a','तेङ्बोचे गुम्बा। हिमाल चढ्नेहरू यहीँ आशीर्वाद लिन्छन्।','Tengboche monastery. Climbers receive their blessing here.'],['b','त्यो सुन्दर हिमाल कुन हो?','Which is that beautiful mountain?'],['a','आमा दब्लम। आमाको घाँटीको माला जस्तै।','Ama Dablam. Like a mother wearing her locket.']]],
 memorial:[
  [['a','यी चैत्य हिमालमा बितेका आरोहीहरूको सम्झनामा बनेका हुन्।','These chortens remember the climbers who died on the mountains.'],['b','एकछिन चुप लागौँ।','Let us be silent for a moment.']]],
 glacier:[
  [['a','ढुङ्गामुनि सबै हिउँ हो। खुम्बु हिमनदी बिस्तारै बगिरहेको छ।','Under these stones it is all ice. The Khumbu Glacier is slowly flowing.'],['b','हिँडेको थाहै हुँदैन!','One cannot see it move!'],['a','दिनको केही सेन्टिमिटर मात्र।','Only some centimetres a day.']]],
 manaslu:[
  [['a','त्यो मनास्लु हो। आत्माको पहाड भन्छन्।','That is Manaslu. They call it the mountain of the spirit.'],['b','कति अग्लो?','How high is it?'],['a','आठ हजार एक सय त्रिसट्ठी मिटर। संसारको आठौँ।','Eight thousand one hundred and sixty-three metres. The eighth in the world.']]],
 pass:[
  [['a','लार्के पास! पाँच हजार एक सय छ मिटर।','Larke Pass! Five thousand one hundred and six metres.'],['b','अब ओरालो मात्र, है?','Now it is only downhill, right?'],['a','हो, तर घुँडाले अर्कै कुरा भन्छ!','Yes, but the knees will say something else!']]],
 phoksundo:[
  [['a','फोक्सुण्डो ताल। नेपालको सबैभन्दा गहिरो ताल।','Phoksundo Lake. The deepest lake in Nepal.'],['b','पानी किन यति निलो?','Why is the water so blue?'],['a','भन्छन्, एउटी राक्षसीले बदला लिन गाउँ डुबाएकी थिइन्। निलो त उनको फिरोजा हो।','They say a demoness drowned a village here in revenge. The blue is her turquoise.']]],
 mardi:[
  [['a','अब डाँडै डाँडा हिँड्ने। दुवैतिर बादल!','Now we walk along the ridge. Clouds on both sides!'],['b','माछापुच्छ्रे त हातैले छुन सकिएला जस्तो छ।','Machhapuchhre looks close enough to touch.'],['a','आँखाले छोऊ, त्यति नै पुग्छ।','Touch it with your eyes, that is enough.']]],
 langtang:[
  [['a','पुरानो लाङटाङ गाउँ दुई हजार बहत्तर सालको भूकम्पमा पुरियो।','The old Langtang village was buried in the earthquake of twenty fifteen.'],['b','अनि गाउँलेले फेरि घर बनाए।','And the people built their homes again.'],['a','हो। हिम्मत त हिमालभन्दा अग्लो हुन्छ।','Yes. Courage stands taller than the mountains.']],
  [['a','क्यान्जिनको चिज खाएका छौ?','Have you tried the cheese of Kyanjin?'],['b','याकको?','From yaks?'],['a','हो! हिँड्ने तागत त्यहीँबाट आउँछ।','Yes! That is where the strength to walk comes from.']]],
 bridge:[
  [['a','यो झोलुङ्गे पुल देख्दा मलाई पहिलो दिनको सम्झना आउँछ।','This hanging bridge reminds me of my very first time.'],['b','किन, के भएको थियो?','Why, what happened?'],['a','बीचमा पुगेपछि हावा आयो, पुल हल्लियो। म त डोरी समातेर बसेँ!','In the middle the wind came and the bridge swung. I just sat down and held the rope!'],['b','अनि कसरी पार गर्नुभयो?','Then how did you get across?'],['a','पछाडिबाट खच्चर आयो। खच्चरदेखि झन् डर लाग्यो, अनि दौडिएँ!','Mules came from behind. They scared me even more, so I ran!'],['b','हाहा! तल नहेर्ने, सीधा हेर्ने।','Haha! Do not look down, look straight ahead.']],
  [['a','पहिले यहाँ पुल थिएन। खोला तर्न आधा दिन लाग्थ्यो।','There was no bridge here before. Crossing the river took half a day.'],['b','वर्षामा त झन् गाह्रो होला?','It must have been harder still in the monsoon?'],['a','वर्षामा त कोही तर्दैनथ्यो। चिठी पनि पारि नै बस्थ्यो।','In the monsoon nobody crossed. Even the letters waited on the other side.']]],
 falls:[
  [['a','झरनाको आवाज सुन्यौ?','Do you hear the waterfall?'],['b','सुनेँ। सासै चिसो भयो।','I do. Even my breath feels cold.'],['a','बुढापाका भन्थे, यहाँ वनदेवी नुहाउन आउँछिन्।','The old people said the forest goddess comes here to bathe.'],['b','त्यसैले चर्को स्वरमा बोल्नु हुँदैन, हैन?','That is why we must not speak loudly, right?'],['a','हो। पानीलाई नमस्ते गरेर मात्र जाने।','Yes. Greet the water first, then walk on.']]],
 gumba:[
  [['a','माने सधैँ दायाँ हातले, घडीको दिशामा घुमाउने।','Turn the prayer wheels with your right hand, always clockwise.'],['b','अनि ‘ॐ मणि पद्मे हुँ’ भन्ने, हैन?','And say “Om mani padme hum”, right?'],['a','हो। चोर्तेनलाई पनि दायाँ पारेर हिँड्ने।','Yes. And keep the chorten on your right as you walk.'],['b','हावाले लुङ्दर हल्लाउँदा प्रार्थना सबैतिर पुग्छ रे।','They say that when the wind moves the flags, the prayer reaches everyone.']]],
 temple:[
  [['a','यो बराह मन्दिर हो। यहाँबाट माथि मासु र अण्डा लैजानु हुँदैन भन्छन्।','This is the Baraha temple. They say no meat or eggs may be carried above it.'],['b','लगे के हुन्छ?','And if someone does?'],['a','देवता रिसाउँछन्, अनि मौसम बिग्रिन्छ।','The gods get angry and the weather turns bad.'],['b','अब बुझेँ! हिजो कसले अण्डा बोकेको थियो?','Now I understand! Who was carrying eggs yesterday?']]],
 fishtail:[
  [['a','त्यो माछापुच्छ्रे हो। अहिलेसम्म कसैले टुप्पो टेकेको छैन।','That is Machhapuchhre. Nobody has ever stood on its top.'],['b','किन? गाह्रो भएर?','Why? Because it is too hard?'],['a','पवित्र हिमाल भएर। त्यहाँ महादेवको वास छ।','Because it is a holy mountain. Lord Shiva lives there.'],['a','सन् उन्नाइस सय सन्ताउन्नमा एउटा टोली टुप्पो नजिकैबाट फर्कियो।','In 1957 a team turned back just below the top.'],['b','राजालाई दिएको वचन राखेछन्।','They kept their promise to the king.']]],
 abc:[
  [['a','आइपुग्यौँ! यो अन्नपूर्ण हो, अन्नकी देवी।','We are here! This is Annapurna, the goddess of the harvest.'],['b','सन् उन्नाइस सय पचासमा पहिलो पटक चढिएको हो, हैन?','It was first climbed in 1950, right?'],['a','हो। आठ हजार मिटरमाथिका हिमालमध्ये सबैभन्दा पहिले चढिएको यही हो।','Yes. Of all the eight-thousand-metre peaks, this was the first to be climbed.'],['b','यत्रो हिमालको काखमा मन नै शान्त हुन्छ।','In the lap of such mountains the heart grows calm.']]],
 nabc:[
  [['a','अन्नपूर्णको उत्तर मोहडा यही हो।','This is the north face of Annapurna.'],['b','पहिलो पटक चढ्नेहरू यतैबाट गएका हुन्?','Did the first climbers go up from this side?'],['a','हो, सन् उन्नाइस सय पचासमा फ्रान्सको टोली यतैबाट चढ्यो।','Yes, in 1950 the French team climbed from here.'],['b','त्यो बेला त नक्सा पनि थिएन होला!','They probably did not even have a map then!']]],
 tilicho:[
  [['a','तिलिचो ताल! चार हजार नौ सय उन्नाइस मिटर।','Tilicho Lake! Four thousand nine hundred and nineteen metres.'],['b','कति निलो! आँखै अडियो।','So blue! I cannot look away.'],['a','बाजेहरू भन्थे, कागभुशुण्डीले गरुडलाई रामायण सुनाएको ताल यही हो।','The elders said this is the lake where Kakbhushundi the crow told the Ramayana to Garuda.'],['b','त्यसैले होला, यहाँ यति शान्त छ।','Maybe that is why it is so peaceful here.']]],
 lake:[
  [['a','पञ्चकुण्ड भनेको पाँचवटा कुण्ड।','Panchakunda means five ponds.'],['b','पानी त ऐना जस्तै छ!','The water is like a mirror!'],['a','पानीमा ढुङ्गा नफाल्नू। हिमालको निद्रा बिग्रिन्छ।','Do not throw stones in. You would wake the mountain.']]],
 cave:[
  [['a','यो ओडार हो। पहिले गोठालाहरू यहीँ बास बस्थे।','This is a rock shelter. Shepherds used to sleep here.'],['b','जाडो हुँदैनथ्यो?','Were they not cold?'],['a','आगो बाल्थे, सातु खान्थे, अनि भेडासँगै सुत्थे।','They lit a fire, ate roasted flour and slept beside their sheep.'],['b','भेडा नै सिरक!','A sheep for a blanket!']]],
 stairs:[
  [['a','यो सिँढी कति होला? म त दुई हजारपछि गन्न छोडेँ।','How many steps are there? I stopped counting after two thousand.'],['b','यहाँका बच्चाहरू दिनदिनै यही बाटो स्कुल जान्छन्।','The children here climb this to school every day.'],['a','अनि हामी चाहिँ दस खुड्किलामै थाक्छौँ!','And we are tired after ten!']]],
 cliff:[
  [['a','यहाँ भित्तातिर टाँसिएर हिँड्नुपर्छ।','Here we must keep close to the wall.'],['b','खच्चर आयो भने?','And if mules come?'],['a','खच्चरलाई बाहिरपट्टि छोड्ने, आफू भित्तापट्टि बस्ने।','Let them pass on the outside, and stand against the wall yourself.']]],
 slide:[
  [['a','यो पहिरो जाने ठाउँ हो। नरोकिई, माथि हेर्दै हिँड्ने।','This is landslide country. Keep moving and keep looking up.'],['b','ढुङ्गा खस्यो भने?','And if a stone falls?'],['a','‘ढुङ्गा!’ भनेर कराउने। बिहानै तर्नु सबैभन्दा राम्रो।','Shout “Stone!” It is best to cross in the morning.']]],
 climb:[
  [['a','यो उकालो लामो छ। ‘बिस्तारै, बिस्तारै’ नै मन्त्र हो।','This climb is long. “Slowly, slowly” is the only mantra.'],['b','सास किन यति छिटो फुल्छ?','Why do I lose my breath so quickly?'],['a','यहाँ सासमा अक्सिजन तलको आधाजति मात्र हुन्छ।','Each breath up here holds only about half the oxygen of the lowlands.'],['b','त्यसो भए म पनि आधा मात्र बोल्छु!','Then I will talk only half as much!']]],
 snow:[
  [['a','यस्तै हिउँमा मेरो बाजेले यतीको पाइला देख्नुभएको थियो।','In snow like this my grandfather once saw the footprints of a yeti.'],['b','भालु होला नि!','It must have been a bear!'],['a','भालु दुई खुट्टाले त्यति टाढा हिँड्दैन। पाइला यत्रो थियो रे!','A bear does not walk that far on two legs. He said the prints were this big!'],['b','राति यस्तो कुरा नगर्नुहोस् न, निद्रा लाग्दैन!','Do not tell such things at night, I will not sleep!']]],
 forest:[
  [['a','वसन्तमा यो वन लालीगुराँसले रातै हुन्छ।','In spring this forest turns red with rhododendrons.'],['b','लालीगुराँस हाम्रो राष्ट्रिय फूल हो।','The rhododendron is our national flower.'],['a','घाँटीमा माछाको काँडा अड्कियो भने गुराँसको फूल खाने, बुढापाकाको औषधि!','If a fish bone sticks in your throat, eat a rhododendron petal. The old people’s medicine!']]],
 village:[
  [['a','आज लजमा तातो दालभात पाइन्छ।','There is hot dal bhat at the lodge today.'],['b','दालभात पावर, चौबीसै घण्टा!','Dal bhat power, twenty-four hours!'],['a','थप्न पनि पाइन्छ, पैसा लाग्दैन!','And second helpings are free!']],
  [['b','यो गाउँका मान्छे कति फुर्तिला!','People in this village are so quick!'],['a','बिहान दुई घण्टा उकालो, बेलुका दुई घण्टा ओरालो।','Two hours uphill in the morning, two hours down in the evening.'],['b','जिम जानै परेन!','No need for a gym!']]]
}
// Talk between friends when nothing special is near.
export const chats={
 friends:[
  [['b','फोनमा नेटवर्क आयो?','Do you have a signal?'],['a','आएन। राम्रै भयो, हाकिमको फोन पनि आउँदैन!','No. Good, then the boss cannot call either!'],['b','अनि फोटो कति खिच्यौ?','And how many photos did you take?'],['a','पाँच सय! सबैमा तिम्रो आँखा बन्द!','Five hundred! Your eyes are closed in every one!']],
  [['b','चियाको तलतल लाग्यो।','I am longing for tea.'],['a','अदुवा हालेको, तातो न तातो!','With ginger, piping hot!'],['b','यो उचाइमा चियाको स्वादै बेग्लै हुन्छ।','Tea has a taste of its own up here.']],
  [['a','यस्तै भीरमा गुरुङ दाइहरू मह काढ्छन्।','On cliffs like these the Gurung honey hunters work.'],['b','डोरीको भर्‍याङमा झुन्डिएर?','Hanging on a rope ladder?'],['a','हो। तल धुवाँ, माथि संसारकै ठूला माहुरी।','Yes. Smoke below, and above them the biggest honey bees in the world.'],['b','अनि त्यो पागल मह खायो भने?','And if you eat that mad honey?'],['a','दुई चम्चापछि हिमाल आफैँ नाच्छ!','After two spoons the mountains dance by themselves!']]],
 porters:[
  [['b','दाइ, भारी कति किलोको छ?','Brother, how heavy is that load?'],['a','चालीस किलो जति। चामल, नुन, अनि लजकी दिदीको ऐना।','About forty kilos. Rice, salt, and a mirror for the lady at the lodge.'],['b','ऐना फुट्यो भने?','And if the mirror breaks?'],['a','त्यही भएर त बिस्तारै हिँडेको!','That is exactly why I walk slowly!']],
  [['b','दाइले यो बाटो कति चोटि हिँड्नुभयो?','How many times have you walked this trail?'],['a','गन्न छोडेको बीस वर्ष भयो।','I stopped counting twenty years ago.'],['b','अझै रमाइलो लाग्छ?','And you still enjoy it?'],['a','हिमाल उही हो, तर हरेक दिन नयाँ देखिन्छ।','The mountain is the same, yet it looks new every day.']],
  [['a','घरमा छोरीले भनेकी छे, ‘बा, हिउँ ल्याइदिनू।’','My daughter told me, “Father, bring me some snow.”'],['b','अनि कसरी लैजानुहुन्छ?','And how will you carry it?'],['a','फोटो खिचेर! पग्लिँदैन नि।','In a photo! That one does not melt.']]],
 elders:[
  [['a','एक दिन घामले हिमाललाई सोधेछ, ‘तिमी सधैँ किन चुप छौ?’','One day the sun asked the mountain, “Why are you always silent?”'],['b','अनि हिमालले के भन्यो?','And what did the mountain say?'],['a','‘म बोलेँ भने हिउँ खस्छ, तलको गाउँ डराउँछ।’','“If I speak, the snow falls, and the village below is afraid.”'],['b','त्यसैले हामी पनि यहाँ बिस्तारै बोल्ने, हैन बाजे?','So that is why we speak softly here, right, grandfather?'],['a','बुझ्यौ! ठूलो मान्छे थोरै बोल्छ।','You have understood! The great speak little.']],
  [['b','बाजे, घुँडा दुखेको छ?','Grandfather, do your knees hurt?'],['a','घुँडा पुरानो भयो, तर बाटो मलाई चिन्छ।','My knees are old, but the trail knows me.'],['b','अर्को चौतारीमा बसौँला है।','Let us sit at the next resting place.']],
  [['a','पहिले नुन लिन तिब्बतसम्म हिँडिन्थ्यो।','Long ago we walked all the way to Tibet for salt.'],['b','कति दिन लाग्थ्यो?','How many days did it take?'],['a','एक महिना। चामल लैजाने, नुन ल्याउने, गीत गाउँदै हिँड्ने।','A month. We carried rice there and salt back, singing all the way.'],['b','म भए त पहिलो दिनै फर्किन्थेँ!','I would have turned back on the first day!']]]
}
// When something happens.
export const events={
 sky:[
  [['b','आहा, मौसम खुल्यो! हिमाल हेर त!','Ah, the sky has cleared! Look at the mountains!']],
  [['a','बादल लाग्यो, घाम लुक्यो।','Clouds have come and the sun is hiding.']],
  [['a','कुहिरो लाग्यो। हामी त कुहिरोको काग जस्तै भयौँ!','The fog is here. We are like the crow lost in the mist!']],
  [['b','कस्तो हावा! टोपी नै उडाउला जस्तो छ।','What a wind! It could blow my hat away.']],
  [['b','पानी पर्न थाल्यो, छाता बिर्सिएँ!','It has started to rain, and I forgot my umbrella!'],['a','हिमालमा मौसमको भर हुँदैन।','You can never trust the weather in the mountains.']],
  [['a','मुसलधारे पानी पर्‍यो! बाटो चिप्लो छ, होस गर।','It is pouring! The path is slippery, be careful.']],
  [['b','ओहो, हिउँ पर्‍यो! कति राम्रो!','Oh, it is snowing! How beautiful!'],['a','टोपी लगाऊ, चिसो लाग्छ।','Put your hat on, you will catch cold.']],
  [['a','हिउँको आँधी आयो! सँगसँगै हिँडौँ, नछुटौँ।','A snowstorm! Let us stay close together.']]],
 Morning:[[['a','शुभ प्रभात! बिहानको घाम कति न्यानो!','Good morning! How warm the early sun is!']]],
 Day:[[['b','घाम चर्कियो, पानी खाऊँ।','The sun is strong now, let us drink some water.']]],
 Evening:[[['a','घाम डुब्दै छ, हिमाल सुनौलो भयो।','The sun is going down and the mountain has turned to gold.']]],
 Night:[[['a','रात पर्‍यो। बत्ती बालौँ, बिस्तारै हिँडौँ।','Night has come. Let us put on our lamps and go slowly.'],['b','आकाश हेर, कति धेरै तारा!','Look at the sky, so many stars!']]],
 thunder:[[['b','आम्मै, कस्तो चट्याङ!','Oh my, what thunder!'],['a','डराउनु पर्दैन, टाढा छ।','No need to fear, it is far away.']]],
 bicycle:[[['b','साइकलमा हिमाल? कस्तो आँट!','The Himalaya by bicycle? What courage!']]],
 horse:[[['b','कति राम्रो घोडा! बाटो छोडौँ।','What a beautiful horse! Let us make way.']]],
 motorbike:[[['a','मोटरसाइकल आयो, छेउ लागौँ!','A motorbike is coming, step aside!']]],
 dog:[[['b','कति राम्रो कुकुर! नाम के हो?','What a lovely dog! What is its name?'],['you','यो {dog} हो।','This is {dog}.'],['a','भोटे कुकुर हो, बाटो राम्ररी चिन्छ।','A mountain dog. It knows the trail well.']]],
 photo:[[['b','फोटो खिच्दै हुनुहुन्छ? हामीलाई पनि राख्नुस् न!','Taking a photo? Put us in it too!']]],
 sit:[[['a','थाक्नुभयो? बसौँ, हतार छैन।','Tired? Let us rest, there is no hurry.']]],
 drink:[[['b','पानी खानु राम्रो, उचाइमा झन् धेरै।','Drinking is good, even more so up high.']]]
}
// What the trekker says alone.
export const self={
 reached:[[['you','आइपुगियो! अब एकछिन आराम।','Made it! Now a little rest.']],[['you','ल, यहाँसम्म आइपुगियो। अगाडि बढौँ!','There, this far already. Onwards!']]],
 finish:[[['you','आहा! जिन्दगीभर सम्झिने दृश्य!','Ah! A view to remember for life!']]],
 cold:[[['you','कस्तो जाडो! हातै कठ्याङ्ग्रियो।','So cold! My hands are frozen.']]],
 thirst:[[['you','तिर्खा लाग्यो, पानी खानुपर्‍यो।','I am thirsty, I should drink.']]],
 hunger:[[['you','भोक लाग्यो। दालभात पाए हुन्थ्यो!','I am hungry. If only there were dal bhat!']]],
 tired:[[['you','थाकियो। एकछिन सास फेरौँ।','I am worn out. Let me catch my breath.']]],
 height:[[['you','टाउको दुख्यो। बिस्तारै जानुपर्छ।','My head hurts. I must go slowly.']]],
 dog:[[['you','कस्तो ज्ञानी कुकुर!','What a good dog!']]],
 danphe:[[['you','ऊ हेर, डाँफे! हाम्रो राष्ट्रिय पन्छी।','Look, a danphe! Our national bird.']],[['you','डाँफे त उड्यो! कस्तो चम्किलो।','The danphe flew up! How it shines.']]],
 naur:[[['you','भिरमा नाउर चरिरहेका छन्।','Blue sheep are grazing on the slope.']]],
 tahr:[[['you','भिरमा झारल चरिरहेका छन्।','Himalayan tahr are grazing on the slope.']]]
}
// Those who live in the villages. call: what the keeper of a lodge calls out to somebody who comes by.
export const home={
 call:[
  [['a','नमस्ते! आउनुहोस् न, तातो चिया छ!','Hello! Come in, there is hot tea!']],
  [['a','नमस्ते! थाक्नुभयो होला, एकछिन बस्नुहोस्।','Hello! You must be tired, sit down for a moment.']],
  [['a','नमस्ते! कता हिँड्नुभएको? चिया खाएर जानुहोस् है!','Hello! Where are you going? Have some tea first!']]],
 Didi:[
  [['you','नमस्ते दिदी! एक कप चिया पाइन्छ?','Hello, Didi! May I have a cup of tea?'],['a','पाइन्छ नि! अदुवा हालेको चिया, तातो छ।','Of course! Tea with ginger, nice and hot.'],['you','कति मीठो! धन्यवाद दिदी।','How good! Thank you, Didi.']],
  [['a','आज कहाँसम्म जाने?','How far are you going today?'],['you','{goal}सम्म जाने मन छ।','I would like to get to {goal}.'],['a','चिया खाएर जानुहोस्, माथि जाडो छ।','Have some tea before you go, it is cold up there.']],
  [['a','चियामा मेरै बारीको तुलसी हालेको छु।','I put basil from my own garden into the tea.'],['you','अहा, जिउ नै तातो भयो!','Ah, that warms me right through!']]],
 Hajurba:[
  [['you','नमस्ते हजुरबुबा! त्यो के हो?','Hello, grandfather! What is that?'],['a','यो माने हो। भित्र प्रार्थना लेखेको कागज छ।','This is a prayer wheel. Inside is a paper with prayers written on it.'],['a','एक फन्को घुमाउनु एक पटक प्रार्थना गर्नु जस्तै हो।','One turn is like saying the prayer once.']],
  [['a','म सानो छँदा यही बाटो नुन बोकेर हिँड्थेँ।','When I was small I walked this same path carrying salt.'],['you','कति दिन लाग्थ्यो?','How many days did it take?'],['a','दस दिन! अहिले त तपाईंहरू रमाइलोका लागि हिँड्नुहुन्छ।','Ten days! Now you people walk it for fun.']],
  [['a','हिमाललाई हतार छैन। हामीलाई पनि छैन।','The mountain is in no hurry. Neither are we.'],['you','राम्रो कुरा गर्नुभयो, हजुरबुबा।','Well said, grandfather.']]],
 Aama:[
  [['you','नमस्ते आमा! के गर्दै हुनुहुन्छ?','Hello, Aama! What are you doing?'],['a','फापर निफन्दै छु, बाबु।','I am winnowing buckwheat, my child.'],['a','हावाले भुस उडाउँछ, दाना नाङ्लोमै बस्छ।','The wind takes the chaff, the grain stays in the basket.']],
  [['a','यसपालि बाली राम्रो भयो।','The harvest was good this year.'],['you','के बनाउनुहुन्छ?','What will you make from it?'],['a','ढिँडो! गुन्द्रुकसँग खाँदा साह्रै मीठो हुन्छ।','Dhindo! With gundruk it tastes wonderful.']],
  [['a','बाटोमा ढुङ्गा चिप्लो छ, हेरेर हिँड्नुहोस् है।','The stones on the path are slippery, watch your step.'],['you','हुन्छ आमा, धन्यवाद!','I will, Aama, thank you!']]]
}
export const guide=[['guide','नमस्ते! ट्रेकमा स्वागत छ।','Hello! Welcome to the trek.'],['you','नमस्ते!','Hello!']]
export const dogNames={Kalu:'कालु',Seti:'सेती'}
// Which stories belong to a stop, sign or landmark, by its English name.
const topics=[[/everest/i,'everest'],[/namche/i,'namche'],[/tengboche/i,'tengboche'],[/memorial/i,'memorial'],[/glacier|gorak|lobuche/i,'glacier'],[/larke/i,'pass'],[/manaslu|samagaun|lho|birendra/i,'manaslu'],[/phoksundo|ringmo/i,'phoksundo'],[/mardi|\bridge|high camp/i,'mardi'],[/langtang|kyanjin/i,'langtang'],[/tilicho lake/i,'tilicho'],[/north annapurna base/i,'nabc'],[/annapurna base/i,'abc'],[/machhapuchhre/i,'fishtail'],[/bridge/i,'bridge'],[/fall|cascade/i,'falls'],[/gumba|stupa|chorten/i,'gumba'],[/temple|shrine/i,'temple'],[/panchakunda/i,'lake'],[/cave|overhang/i,'cave'],[/stair/i,'stairs'],[/cliff/i,'cliff'],[/landslide/i,'slide'],[/snow/i,'snow'],[/climb to/i,'climb'],[/forest|bamboo/i,'forest'],[/./,'village']]
export const topic=name=>topics.find(([test])=>test.test(name))[1]
