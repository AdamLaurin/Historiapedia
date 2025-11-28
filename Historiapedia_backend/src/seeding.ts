import * as tagTypeModel from "./models/TagTypeModel.js";
import * as tagModel from "./models/TagModel.js";
import * as contentPageModel from "./models/ContentPageModel.js";
import * as usersModel from "./models/UsersModel.js";
import { logger } from "./logger.js";

export async function seedDb(): Promise<void> {
    try {
        logger.info("Seeding Commenced");

        await tagTypeModel.createTagType("Wars");
        await tagTypeModel.createTagType("States");
        await tagTypeModel.createTagType("Eras");
        await tagTypeModel.createTagType("Vehicles");
        await tagTypeModel.createTagType("Movements");
        await tagTypeModel.createTagType("Weapons");
        // extra additions:
        await tagTypeModel.createTagType("Science");

        await tagModel.createTag("World War 2", "Wars");
        await tagModel.createTag("World War 1", "Wars");
        await tagModel.createTag("War of Spanish Succession", "Wars");
        await tagModel.createTag("Punic Wars", "Wars");
        await tagModel.createTag("Ancient Rome", "States");
        await tagModel.createTag("France", "States");
        await tagModel.createTag("Canada", "States");
        await tagModel.createTag("Tanks", "Vehicles");
        await tagModel.createTag("World War 2 Tanks", "Vehicles");
        await tagModel.createTag("Scholasticism", "Movements");
        await tagModel.createTag("Enlightenment", "Movements");
        await tagModel.createTag("Swords", "Weapons");
        await tagModel.createTag("Siege Engines", "Weapons");
        await tagModel.createTag("20th century", "Eras");
        await tagModel.createTag("Middle Ages", "Eras");
        await tagModel.createTag("Antiquity", "Eras");
        // extra additions:
        await tagModel.createTag("Chemistry","Science");
        await tagModel.createTag("Physics","Science");
        await tagModel.createTag("Cold War Tanks","Vehicles");

        await contentPageModel.addArticle("Battle of Cannae", "The Battle of Cannae was a key engagement of the Second Punic War between the Roman Republic and Carthage, fought on 2 August 216 BC near the ancient village of Cannae in Apulia, southeast Italy. The Carthaginians and their allies, led by Hannibal, surrounded and practically annihilated a larger Roman and Italian army under the consuls Lucius Aemilius Paullus and Gaius Terentius Varro. It is regarded as one of the greatest tactical feats in military history and one of the worst defeats in Roman history, and it cemented Hannibal's reputation as one of antiquity's greatest tacticians.",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/The_Death_of_Paulus_Aemilius_at_the_Battle_of_Cannae_%28Yale_University_Art_Gallery_scan%29.jpg/1280px-The_Death_of_Paulus_Aemilius_at_the_Battle_of_Cannae_%28Yale_University_Art_Gallery_scan%29.jpg"],
            ["Punic Wars", "Ancient Rome", "Antiquity"]);
        await contentPageModel.addArticle("Mark I", "The Mark I was the world's first tank, a tracked, armed, and armoured vehicle, to enter combat. The name \"tank\" was initially a code name to maintain secrecy and disguise its true purpose. The tank was developed in 1915 to break the stalemate of trench warfare. It could survive the machine gun and small-arms fire in \"no man's land\", travel over difficult terrain, crush barbed wire, and cross trenches to assault fortified enemy positions with powerful armament. Tanks also carried supplies and troops.",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/f/f6/British_Mark_I_male_tank_Somme_25_September_1916.jpg/1280px-British_Mark_I_male_tank_Somme_25_September_1916.jpg"],
            ["World War 1", "20th century", "Tanks"]);
        await contentPageModel.addArticle("Thomas Aquinas", "Thomas Aquinas OP (c.1225-7 March 1274) was an Italian Dominican friar and priest, the foremost Scholastic thinker, as well as one of the most influential philosophers and theologians in the Western tradition. He was from the county of Aquino in the Kingdom of Sicily. Thomas was a proponent of natural theology and the father of a school of thought (encompassing both theology and philosophy) known as Thomism. Central to his thought was the doctrine of natural law, which he argued was accessible to human reason and grounded in the very nature of human beings, providing a basis for understanding" +
            " individual rights and moral duties. He argued that God is the source of the light of natural reason and the light of faith. He embraced several ideas put forward by Aristotle and attempted to synthesize Aristotelian philosophy with the principles of Christianity. Aquinas' natural law theory has been influential in shaping ideas about human liberty and the moral limits of government authority. He has been described as \"the most influential thinker of the medieval period\" and \"the greatest of the medieval philosopher-theologians" +
            " Thomas's best-known works are the unfinished Summa Theologica, or Summa Theologiae (1265-1274), the Disputed Questions on Truth (1256-1259) and the Summa contra Gentiles (1259-1265). His commentaries on Christian Scripture and on Aristotle also form an important part of his body of work. He is also notable for his Eucharistic hymns, which form a part of the Church's liturgy. As a Doctor of the Church, Thomas Aquinas is considered one of the Catholic Church's greatest theologians and philosophers. He is known in Catholic theology as the Doctor Angelicus (\"Angelic Doctor\", with the title \"doctor\" meaning \"teacher\"), " +
            "and the Doctor Communis (\"Universal Doctor\"). In 1999, John Paul II added a new title to these traditional ones: Doctor Humanitatis (\"Doctor of Humanity/Humaneness\").",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/0/0a/St-thomas-aquinasFXD.jpg/500px-St-thomas-aquinasFXD.jpg"],
            ["Middle Ages", "Scholasticism"]);
        await contentPageModel.addArticle("Trebuchet", "A trebuchet (French: trébuchet) is a type of catapult that uses a hinged arm with a sling attached to the tip to launch a projectile. It was a common powerful siege engine until the advent of gunpowder. The design of a trebuchet allows it to launch projectiles of greater weights and further distances than a traditional catapult. There are two main types of trebuchet. The first is the traction trebuchet, or mangonel, which uses manpower to swing the arm. It first appeared in China by the 4th century BC. It spread westward, possibly via the Avars, and was adopted by the Byzantines, Persians, Arabs, " +
            "and other neighboring peoples by the sixth to seventh centuries AD. The later, and often larger and more powerful, counterweight trebuchet, also known as the counterpoise trebuchet, uses a counterweight to swing the arm. It appeared in both Christian and Muslim lands around the Mediterranean in the 12th century, and was carried back to China by the Mongols in the 13th century",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/b/b2/Trebuchet_Castelnaud.jpg/1280px-Trebuchet_Castelnaud.jpg", "https://upload.wikimedia.org/wikipedia/commons/a/a1/MongolsBesiegingACityInTheMiddleEast13thCentury.jpg"],
            ["Middle Ages", "Siege Engines"]);
        // extra additions:
        await contentPageModel.addArticle("Haber-Bosch Process",
            "The history of the Haber-Bosch process begins with the invention of the Haber process at the dawn of the twentieth century. The process allows the economical fixation of atmospheric dinitrogen in the form of ammonia, which in turn allows for the industrial synthesis of various explosives and nitrogen fertilizers, and is probably the most important industrial process developed during the twentieth century."+ 
            " In 1909, German chemist Fritz Haber successfully fixed atmospheric nitrogen in a laboratory. This success had extremely attractive military, industrial and agricultural applications. In 1913, barely five years later, a research team from BASF, led by Carl Bosch, developed the first industrial-scale application of the Haber process"+
            " In the early twenty-first century, the effectiveness of the Haber process (and its analogues) is such that these processes satisfy more than 99% of global demand for synthetic ammonia, a demand which exceeds 100 million tons annually.",
            ["https://upload.wikimedia.org/wikipedia/commons/1/1a/The_Haber%E2%80%93Bosch_process.png?20160308235812","https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Fritz_Haber.png/640px-Fritz_Haber.png"],
            ["20th century","Chemistry"]);
        await contentPageModel.addArticle("M103 Heavy Tank",
            "The M103 heavy tank (officially designated 120mm gun combat tank M103, initially T43) was a heavy tank that served in the United States Army and the United States Marine Corps during the Cold War. Introduced in 1957, it served until 1974, by which time evolution of the concept of a main battle tank considered heavy tanks obsolete."+
            " Like the contemporary British Conqueror, the M103 was designed to counter Soviet heavy tanks, such as the later IS-series tanks or the T-10, if conflict with the Eastern Bloc broke out. Its long-ranged 4.7 in (120 mm) cannon was designed to destroy enemy tanks at extreme distances."+
            " Testing was unsatisfactory, with the tanks failing to meet Continental Army Command's standards and being put into storage in August 1955. Following the approval of 98 improvements the tank was redesignated the M103 Heavy Tank in April 1956. Of the 300 T43E1s built, 80 went to the US Army (74 of which were rebuilt to M103 standard), and 220 were accepted by the US Marine Corps, to be used as infantry support, rebuilt successively to improved M103A1 and then later M103A2 standards."+
            " The M103 was placed on the road to obsolescence when the US Army shifted to the concept of a single main battle tank optimizing firepower, protection, and mobility in a single medium tank design. The U.S. M60 tank fulfilled the breakthrough functions of M103 heavy tank while retaining the mobility of M48 medium tanks",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/Amerikaans-Spaanse_marine-oefeningen%2C_Bestanddeelnr_917-0691.jpg/500px-Amerikaans-Spaanse_marine-oefeningen%2C_Bestanddeelnr_917-0691.jpg"],
            ["20th century","Cold War Tanks"]
        );
        await contentPageModel.addArticle("Zweihänder",
            "The Zweihänder (literally 'two-hander') is a large two-handed sword that was used primarily during the 16th century."+
            " This represented the final stage in the trend of making very large swords, which started in the 14th century, and ended in the 16th century. In its developed form, the Zweihänder acquired the handling characteristics of a polearm rather than a sword due to its increased size and weight, therefore adding to its striking power and longer reach. Consequently, it was not carried in a sheath, but across the shoulder like a pike or halberd."+
            " The weapon is mostly associated with either Swiss or German mercenaries known as Landsknechte, and their wielders were known as Doppelsöldner. However, the Swiss outlawed their use, while the Landsknechte kept using them until much later.",
            ["https://upload.wikimedia.org/wikipedia/commons/thumb/8/8f/Landsknecht_1.JPG/250px-Landsknecht_1.JPG","https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/%CE%A5%CF%80%CE%B5%CF%81%CE%BC%CE%B5%CE%B3%CE%AD%CE%B8%CE%B7%CF%82_%CE%A3%CF%80%CE%AC%CE%B8%CE%B7.jpg/250px-%CE%A5%CF%80%CE%B5%CF%81%CE%BC%CE%B5%CE%B3%CE%AD%CE%B8%CE%B7%CF%82_%CE%A3%CF%80%CE%AC%CE%B8%CE%B7.jpg"],
            ["Middle Ages","Swords"]
        );

        // Not all user features are implemented yet
        await usersModel.createUser("admin", "Adam.admin@admin.net", "A simple admin", "Admin123@");
        await usersModel.updateUserRole("admin", "admin");
        await usersModel.createUser("editor", "Leon.editor@editor.net", "Who can speak to the mysteries of this fellow", "Test123@");
        await usersModel.updateUserRole("editor", "editor");
        await usersModel.createUser("Jake", "Jake.Jake@Jake.net", "Hi, I'm Jake", "Test123@");

        logger.info("Seeding completed without thrown errors");
    } catch (err: unknown) {
        if (err instanceof Error)
            logger.error("Seeding error" + err.message);
        else
            logger.error("Unknown seeding error" + err);
    }
}