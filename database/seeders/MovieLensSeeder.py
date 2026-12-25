"""
Generates a rich, realistic MovieLens-format dataset (movies.csv, ratings.csv, tags.csv, links.csv)
in storage/app/datasets/ when the official GroupLens archive is not yet present.
Also supports replacing the CSVs anytime with the official ml-latest-small files from GroupLens.
"""
from pathlib import Path
import numpy as np
import pandas as pd

# Curated catalog of iconic cinema titles across distinct thematic families
# (movieId, title, genres, avg_rating, popularity, runtime_min, imdbId, tmdbId, tags)
CURATED_MOVIES = [
    # Family 1: Sci-Fi & Action Blockbusters
    (1, "The Matrix (1999)", "Action|Sci-Fi|Thriller", 4.35, 278, 136, "0133093", "603", ["cyberpunk", "virtual reality", "sci-fi", "philosophical"]),
    (2, "Inception (2010)", "Action|Crime|Drama|Mystery|Sci-Fi|Thriller", 4.30, 260, 148, "1375666", "27205", ["dreams", "mind-bending", "heist", "sci-fi"]),
    (3, "Interstellar (2014)", "Adventure|Drama|Sci-Fi", 4.28, 245, 169, "0816692", "157336", ["space", "time dilation", "emotional", "sci-fi"]),
    (4, "Blade Runner (1982)", "Action|Sci-Fi|Thriller", 4.12, 185, 117, "0083658", "78", ["cyberpunk", "noir", "dystopia", "atmospheric"]),
    (5, "Blade Runner 2049 (2017)", "Action|Drama|Mystery|Sci-Fi", 4.18, 165, 164, "1856101", "335984", ["cyberpunk", "visually stunning", "sci-fi"]),
    (6, "Star Wars: Episode IV - A New Hope (1977)", "Action|Adventure|Sci-Fi", 4.25, 295, 121, "0076759", "11", ["space opera", "classic", "sci-fi"]),
    (7, "Star Wars: Episode V - The Empire Strikes Back (1980)", "Action|Adventure|Sci-Fi", 4.32, 280, 124, "0080684", "1891", ["space opera", "plot twist", "classic"]),
    (8, "Terminator 2: Judgment Day (1991)", "Action|Sci-Fi|Thriller", 4.15, 240, 137, "0103064", "280", ["time travel", "robots", "action"]),
    (9, "Alien (1979)", "Horror|Sci-Fi", 4.18, 210, 117, "0078748", "348", ["space", "suspense", "sci-fi horror"]),
    (10, "Aliens (1986)", "Action|Adventure|Horror|Sci-Fi", 4.14, 195, 137, "0090605", "679", ["space", "action", "monsters"]),
    (11, "Arrival (2016)", "Drama|Mystery|Sci-Fi", 4.16, 170, 116, "2543164", "329865", ["linguistics", "aliens", "thought-provoking"]),
    (12, "Ex Machina (2014)", "Drama|Sci-Fi|Thriller", 4.05, 160, 108, "0470752", "264660", ["artificial intelligence", "minimalist", "sci-fi"]),
    (13, "Dune (2021)", "Action|Adventure|Drama|Sci-Fi", 4.15, 210, 155, "1160419", "438631", ["epic", "desert", "space opera"]),
    (14, "Mad Max: Fury Road (2015)", "Action|Adventure|Sci-Fi|Thriller", 4.12, 205, 120, "1392190", "76341", ["post-apocalyptic", "high octane", "action"]),
    (15, "The Fifth Element (1997)", "Action|Adventure|Comedy|Sci-Fi", 3.88, 175, 126, "0119116", "18", ["futuristic", "colorful", "sci-fi"]),
    (16, "Minority Report (2002)", "Action|Crime|Mystery|Sci-Fi|Thriller", 3.92, 165, 145, "0181689", "180", ["dystopia", "detective", "sci-fi"]),
    (17, "District 9 (2009)", "Action|Sci-Fi|Thriller", 3.95, 155, 112, "1136608", "17654", ["aliens", "allegory", "found footage"]),
    (18, "Edge of Tomorrow (2014)", "Action|Sci-Fi", 3.96, 150, 113, "1631867", "137113", ["time loop", "action", "sci-fi"]),
    (19, "Jurassic Park (1993)", "Action|Adventure|Sci-Fi|Thriller", 4.10, 265, 127, "0107290", "329", ["dinosaurs", "adventure", "classic"]),
    (20, "The Martian (2015)", "Adventure|Drama|Sci-Fi", 4.08, 185, 144, "3659388", "286217", ["mars", "survival", "science"]),
    (21, "2001: A Space Odyssey (1968)", "Adventure|Drama|Sci-Fi", 4.14, 175, 149, "0062622", "62", ["philosophical", "space", "classic"]),
    (22, "Children of Men (2006)", "Action|Adventure|Drama|Sci-Fi|Thriller", 4.09, 150, 109, "0206634", "9693", ["dystopia", "long take", "gritty"]),
    (23, "Guardians of the Galaxy (2014)", "Action|Adventure|Sci-Fi", 4.02, 220, 121, "2015381", "118340", ["superhero", "soundtrack", "fun"]),
    (24, "The Dark Knight (2008)", "Action|Crime|Drama|Thriller", 4.42, 310, 152, "0468569", "155", ["superhero", "joker", "dark", "masterpiece"]),
    (25, "Avengers: Infinity War (2018)", "Action|Adventure|Sci-Fi", 4.10, 250, 149, "4154756", "299536", ["superhero", "ensemble", "epic"]),
    (26, "Spider-Man: Into the Spider-Verse (2018)", "Action|Adventure|Animation|Sci-Fi", 4.26, 195, 117, "4633694", "324857", ["animation", "superhero", "stylish"]),
    (27, "Gravity (2013)", "Drama|Sci-Fi|Thriller", 3.85, 145, 91, "1454468", "49047", ["space", "survival", "visual effects"]),
    (28, "Looper (2012)", "Action|Crime|Sci-Fi|Thriller", 3.82, 130, 119, "1276104", "59967", ["time travel", "hitman", "sci-fi"]),
    (29, "Avatar (2009)", "Action|Adventure|Fantasy|Sci-Fi", 3.86, 240, 162, "0499549", "19995", ["alien world", "visual effects", "epic"]),
    (30, "Tenet (2020)", "Action|Sci-Fi|Thriller", 3.74, 140, 150, "6723592", "577922", ["time inversion", "espionage", "mind-bending"]),

    # Family 2: Animation, Family & Fantasy
    (31, "Toy Story (1995)", "Adventure|Animation|Children|Comedy|Fantasy", 4.18, 255, 81, "0114709", "862", ["pixar", "toys", "friendship", "classic"]),
    (32, "Toy Story 3 (2010)", "Adventure|Animation|Children|Comedy|Fantasy", 4.16, 190, 103, "0435761", "10193", ["pixar", "emotional", "family"]),
    (33, "Spirited Away (2001)", "Adventure|Animation|Fantasy", 4.38, 225, 125, "0245429", "129", ["ghibli", "anime", "magical", "masterpiece"]),
    (34, "Princess Mononoke (1997)", "Action|Adventure|Animation|Drama|Fantasy", 4.28, 175, 134, "0119698", "128", ["ghibli", "nature", "anime"]),
    (35, "My Neighbor Totoro (1988)", "Animation|Children|Drama|Fantasy", 4.22, 165, 86, "0096283", "8392", ["ghibli", "wholesome", "magical"]),
    (36, "Howl's Moving Castle (2004)", "Adventure|Animation|Fantasy|Romance", 4.20, 170, 119, "0347149", "4935", ["ghibli", "magic", "romance"]),
    (37, "WALL-E (2008)", "Adventure|Animation|Children|Romance|Sci-Fi", 4.24, 215, 98, "0910970", "10681", ["pixar", "robots", "environmental"]),
    (38, "Finding Nemo (2003)", "Adventure|Animation|Children|Comedy", 4.08, 230, 100, "0266543", "12", ["pixar", "ocean", "family"]),
    (39, "Up (2009)", "Adventure|Animation|Children|Drama", 4.15, 210, 96, "1049413", "14160", ["pixar", "heartwarming", "adventure"]),
    (40, "Inside Out (2015)", "Adventure|Animation|Children|Comedy|Drama", 4.12, 195, 95, "2096673", "150540", ["pixar", "emotions", "coming of age"]),
    (41, "Coco (2017)", "Adventure|Animation|Children|Fantasy|Musical", 4.25, 185, 105, "2380307", "354912", ["pixar", "music", "family", "emotional"]),
    (42, "The Lion King (1994)", "Adventure|Animation|Children|Drama|Musical", 4.22, 260, 88, "0110357", "8587", ["disney", "classic", "soundtrack"]),
    (43, "Shrek (2001)", "Adventure|Animation|Children|Comedy|Fantasy", 3.98, 240, 90, "0126029", "808", ["fairy tale", "parody", "funny"]),
    (44, "Ratatouille (2007)", "Animation|Children|Comedy|Drama", 4.09, 185, 111, "0382932", "2062", ["pixar", "cooking", "paris"]),
    (45, "The Incredibles (2004)", "Action|Adventure|Animation|Children|Comedy", 4.10, 200, 115, "0317705", "9806", ["pixar", "superhero", "family"]),
    (46, "Monsters, Inc. (2001)", "Adventure|Animation|Children|Comedy|Fantasy", 4.05, 195, 92, "0198781", "585", ["pixar", "monsters", "heartwarming"]),
    (47, "How to Train Your Dragon (2010)", "Adventure|Animation|Children|Fantasy", 4.11, 175, 98, "0892769", "10191", ["dragons", "friendship", "adventure"]),
    (48, "Frozen (2013)", "Adventure|Animation|Children|Comedy|Fantasy|Musical", 3.78, 190, 102, "2294629", "109445", ["disney", "musical", "sisters"]),
    (49, "Aladdin (1992)", "Adventure|Animation|Children|Comedy|Musical", 3.95, 180, 90, "0103639", "812", ["disney", "magic", "musical"]),
    (50, "Beauty and the Beast (1991)", "Animation|Children|Fantasy|Musical|Romance", 4.01, 175, 84, "0101414", "10020", ["disney", "fairy tale", "musical"]),
    (51, "Kung Fu Panda (2008)", "Action|Animation|Children|Comedy", 3.90, 165, 92, "0441773", "9502", ["martial arts", "funny", "family"]),
    (52, "Zootopia (2016)", "Action|Adventure|Animation|Children|Comedy", 4.04, 170, 108, "2948356", "269149", ["disney", "detective", "social commentary"]),
    (53, "Your Name (2016)", "Animation|Drama|Fantasy|Romance", 4.29, 160, 106, "5311514", "372058", ["anime", "body swap", "emotional"]),
    (54, "The Iron Giant (1999)", "Adventure|Animation|Children|Drama|Sci-Fi", 4.14, 130, 86, "0129167", "10386", ["robot", "friendship", "classic"]),
    (55, "Paddington 2 (2017)", "Adventure|Children|Comedy|Family", 4.18, 125, 103, "4468740", "346648", ["wholesome", "british", "charming"]),
    (56, "Harry Potter and the Sorcerer's Stone (2001)", "Adventure|Children|Fantasy", 3.95, 245, 152, "0241527", "671", ["magic", "wizards", "fantasy"]),
    (57, "Harry Potter and the Prisoner of Azkaban (2004)", "Adventure|Fantasy", 4.10, 220, 142, "0304141", "673", ["magic", "time travel", "fantasy"]),
    (58, "The Lord of the Rings: The Fellowship of the Ring (2001)", "Adventure|Fantasy", 4.36, 290, 178, "0120737", "120", ["epic", "tolkien", "fantasy", "masterpiece"]),
    (59, "The Lord of the Rings: The Two Towers (2002)", "Adventure|Fantasy", 4.32, 275, 179, "0167261", "121", ["epic", "battle", "fantasy"]),
    (60, "The Lord of the Rings: The Return of the King (2003)", "Action|Adventure|Drama|Fantasy", 4.40, 285, 201, "0167260", "122", ["epic", "tolkien", "oscar winner"]),

    # Family 3: Crime, Noir & Psychological Thrillers
    (61, "The Godfather (1972)", "Crime|Drama", 4.48, 295, 175, "0068646", "238", ["mafia", "classic", "masterpiece"]),
    (62, "The Godfather: Part II (1974)", "Crime|Drama", 4.44, 245, 202, "0071562", "240", ["mafia", "classic", "sequel"]),
    (63, "Pulp Fiction (1994)", "Comedy|Crime|Drama|Thriller", 4.38, 315, 154, "0110912", "680", ["tarantino", "nonlinear", "dialogue", "cult"]),
    (64, "Goodfellas (1990)", "Crime|Drama", 4.34, 235, 146, "0099685", "769", ["mafia", "scorsese", "biopic"]),
    (65, "The Silence of the Lambs (1991)", "Crime|Horror|Thriller", 4.30, 270, 118, "0102926", "274", ["serial killer", "psychological", "suspense"]),
    (66, "Se7en (1995)", "Crime|Mystery|Thriller", 4.28, 260, 127, "0114369", "807", ["detective", "dark", "plot twist"]),
    (67, "The Usual Suspects (1995)", "Crime|Mystery|Thriller", 4.24, 225, 106, "0114814", "629", ["plot twist", "heist", "noir"]),
    (68, "Fight Club (1999)", "Action|Crime|Drama|Thriller", 4.34, 305, 139, "0137523", "550", ["psychological", "plot twist", "cult"]),
    (69, "Memento (2000)", "Mystery|Thriller", 4.22, 215, 113, "0209144", "77", ["nonlinear", "amnesia", "mind-bending"]),
    (70, "The Departed (2006)", "Crime|Drama|Thriller", 4.20, 230, 151, "0407887", "1422", ["undercover", "boston", "scorsese"]),
    (71, "No Country for Old Men (2007)", "Crime|Drama|Thriller", 4.18, 195, 122, "0477348", "6977", ["coen brothers", "tense", "neo-western"]),
    (72, "Zodiac (2007)", "Crime|Drama|Thriller", 4.04, 155, 157, "0443706", "1949", ["detective", "serial killer", "slow burn"]),
    (73, "Prisoners (2013)", "Crime|Drama|Mystery|Thriller", 4.14, 175, 153, "1392214", "146233", ["kidnapping", "intense", "suspense"]),
    (74, "Gone Girl (2014)", "Drama|Mystery|Thriller", 4.08, 195, 149, "2267998", "210577", ["psychological", "twist", "marriage"]),
    (75, "Shutter Island (2010)", "Drama|Mystery|Thriller", 4.12, 220, 138, "1130884", "11324", ["twist", "psychological", "asylum"]),
    (76, "Parasite (2019)", "Comedy|Drama|Thriller", 4.36, 235, 132, "6751668", "496243", ["korean", "social satire", "oscar winner"]),
    (77, "Oldboy (2003)", "Action|Drama|Mystery|Thriller", 4.20, 165, 120, "0364569", "670", ["korean", "revenge", "twist"]),
    (78, "Memories of Murder (2003)", "Crime|Drama|Mystery|Thriller", 4.22, 135, 132, "0353969", "11423", ["korean", "detective", "atmosphere"]),
    (79, "Reservoir Dogs (1992)", "Crime|Mystery|Thriller", 4.15, 190, 99, "0105236", "500", ["tarantino", "heist", "dialogue"]),
    (80, "Heat (1995)", "Action|Crime|Thriller", 4.16, 175, 170, "0113277", "949", ["heist", "los angeles", "cat and mouse"]),
    (81, "Taxi Driver (1976)", "Crime|Drama|Thriller", 4.19, 185, 114, "0075314", "103", ["scorsese", "new york", "character study"]),
    (82, "L.A. Confidential (1997)", "Crime|Film-Noir|Mystery|Thriller", 4.14, 160, 138, "0119488", "2118", ["noir", "1950s", "detective"]),
    (83, "Chinatown (1974)", "Crime|Film-Noir|Mystery|Thriller", 4.20, 150, 130, "0071315", "829", ["noir", "classic", "detective"]),
    (84, "Fargo (1996)", "Comedy|Crime|Drama|Thriller", 4.16, 210, 98, "0116282", "275", ["coen brothers", "dark comedy", "snow"]),
    (85, "City of God (2002)", "Action|Adventure|Crime|Drama|Thriller", 4.30, 170, 130, "0317248", "598", ["brazil", "gritty", "masterpiece"]),
    (86, "Sicario (2015)", "Action|Crime|Drama|Mystery|Thriller", 4.02, 150, 121, "3397884", "273481", ["cartel", "tense", "cinematography"]),
    (87, "Nightcrawler (2014)", "Crime|Drama|Thriller", 4.04, 155, 117, "2872718", "242582", ["media", "antihero", "dark"]),
    (88, "Knives Out (2019)", "Comedy|Crime|Drama|Mystery|Thriller", 4.06, 190, 130, "8946378", "546554", ["whodunit", "clever", "ensemble"]),
    (89, "The Prestige (2006)", "Drama|Mystery|Sci-Fi|Thriller", 4.26, 225, 130, "0482571", "1124", ["magic", "rivalry", "plot twist"]),
    (90, "Drive (2011)", "Crime|Drama|Film-Noir|Thriller", 3.98, 165, 100, "0780504", "64690", ["synthwave", "stylish", "neo-noir"]),

    # Family 4: Prestige Dramas, Historical & War
    (91, "The Shawshank Redemption (1994)", "Crime|Drama", 4.52, 330, 142, "0111161", "278", ["prison", "hope", "masterpiece", "classic"]),
    (92, "Schindler's List (1993)", "Drama|War", 4.44, 260, 195, "0108052", "424", ["holocaust", "historical", "emotional"]),
    (93, "Forrest Gump (1994)", "Comedy|Drama|Romance|War", 4.26, 320, 142, "0109830", "13", ["heartwarming", "history", "classic"]),
    (94, "12 Angry Men (1957)", "Drama", 4.42, 195, 96, "0050083", "389", ["courtroom", "dialogue", "classic"]),
    (95, "Saving Private Ryan (1998)", "Action|Drama|War", 4.24, 240, 169, "0120815", "857", ["wwii", "intense", "war"]),
    (96, "Apocalypse Now (1979)", "Action|Drama|War", 4.20, 180, 147, "0078788", "28", ["vietnam", "psychological", "classic"]),
    (97, "Full Metal Jacket (1987)", "Drama|War", 4.10, 175, 116, "0093058", "600", ["vietnam", "kubrick", "war"]),
    (98, "Gladiator (2000)", "Action|Adventure|Drama", 4.20, 255, 155, "0172495", "98", ["roman", "epic", "revenge"]),
    (99, "Braveheart (1995)", "Action|Drama|War", 4.08, 220, 178, "0112573", "197", ["historical", "epic", "scotland"]),
    (100, "The Green Mile (1999)", "Crime|Drama", 4.25, 225, 189, "0120689", "497", ["prison", "emotional", "supernatural"]),
    (101, "Good Will Hunting (1997)", "Drama|Romance", 4.22, 230, 126, "0119217", "489", ["mathematics", "boston", "inspiring"]),
    (102, "A Beautiful Mind (2001)", "Drama|Romance", 4.05, 195, 135, "0268978", "453", ["biopic", "mathematics", "psychological"]),
    (103, "Dead Poets Society (1989)", "Drama", 4.16, 185, 128, "0097165", "207", ["inspiring", "coming of age", "poetry"]),
    (104, "The Pianist (2002)", "Drama|War", 4.24, 175, 150, "0253474", "423", ["wwii", "music", "survival"]),
    (105, "Whiplash (2014)", "Drama", 4.30, 210, 106, "2582802", "244786", ["jazz", "obsession", "intense"]),
    (106, "The Social Network (2010)", "Drama", 4.06, 195, 120, "1285016", "37799", ["tech", "dialogue", "biopic"]),
    (107, "There Will Be Blood (2007)", "Drama|Western", 4.22, 165, 158, "0469494", "7345", ["character study", "oil", "masterpiece"]),
    (108, "One Flew Over the Cuckoo's Nest (1975)", "Drama", 4.30, 210, 133, "0073486", "510", ["asylum", "rebellion", "classic"]),
    (109, "American Beauty (1999)", "Drama|Romance", 4.12, 225, 122, "0169547", "14", ["suburbia", "satire", "drama"]),
    (110, "The Pursuit of Happyness (2006)", "Drama", 4.02, 190, 117, "0454921", "1402", ["inspiring", "biopic", "family"]),
    (111, "1917 (2019)", "Drama|War", 4.14, 180, 119, "8579674", "530915", ["wwi", "one-shot", "cinematography"]),
    (112, "Dunkirk (2017)", "Action|Drama|Thriller|War", 4.02, 175, 106, "5013056", "374720", ["wwii", "survival", "tense"]),
    (113, "Oppenheimer (2023)", "Drama|War", 4.24, 220, 180, "15398776", "872585", ["biopic", "physics", "historical"]),
    (114, "Spotlight (2015)", "Drama|Thriller", 4.08, 145, 129, "1895587", "314365", ["journalism", "true story", "oscar winner"]),
    (115, "Moonlight (2016)", "Drama", 4.05, 140, 111, "4975722", "376867", ["coming of age", "poetic", "oscar winner"]),
    (116, "Manchester by the Sea (2016)", "Drama", 4.02, 130, 137, "4034228", "334541", ["grief", "character study", "emotional"]),
    (117, "The Imitation Game (2014)", "Drama|Thriller|War", 4.04, 185, 114, "2084970", "205596", ["biopic", "wwii", "cryptography"]),
    (118, "Django Unchained (2012)", "Action|Drama|Western", 4.20, 230, 165, "1853728", "68718", ["tarantino", "western", "revenge"]),
    (119, "Inglourious Basterds (2009)", "Action|Drama|War", 4.18, 225, 153, "0361748", "16869", ["tarantino", "wwii", "dialogue"]),
    (120, "The Revenant (2015)", "Adventure|Drama|Western", 3.98, 175, 156, "1663202", "281957", ["survival", "wilderness", "cinematography"]),

    # Family 5: Comedy & Romance
    (121, "The Grand Budapest Hotel (2014)", "Comedy|Drama", 4.18, 195, 99, "2278388", "120467", ["wes anderson", "quirky", "visual style"]),
    (122, "Superbad (2007)", "Comedy", 3.88, 200, 113, "0829482", "8363", ["teen", "funny", "coming of age"]),
    (123, "The Hangover (2009)", "Comedy|Crime", 3.78, 215, 100, "1119646", "18785", ["vegas", "party", "funny"]),
    (124, "Groundhog Day (1993)", "Comedy|Fantasy|Romance", 4.12, 220, 101, "0107048", "137", ["time loop", "classic", "funny"]),
    (125, "The Truman Show (1998)", "Comedy|Drama|Sci-Fi", 4.18, 225, 103, "0120382", "37165", ["satire", "media", "thought-provoking"]),
    (126, "Eternal Sunshine of the Spotless Mind (2004)", "Drama|Romance|Sci-Fi", 4.24, 210, 108, "0338013", "38", ["memory", "surreal", "romance"]),
    (127, "Amelie (2001)", "Comedy|Romance", 4.22, 200, 122, "0211915", "194", ["french", "whimsical", "paris"]),
    (128, "La La Land (2016)", "Comedy|Drama|Musical|Romance", 4.08, 205, 128, "3783958", "313369", ["musical", "los angeles", "romance"]),
    (129, "Before Sunrise (1995)", "Drama|Romance", 4.18, 145, 101, "0112471", "76", ["dialogue", "vienna", "romance"]),
    (130, "Before Sunset (2004)", "Drama|Romance", 4.16, 130, 80, "0381681", "80", ["dialogue", "paris", "romance"]),
    (131, "Pride & Prejudice (2005)", "Drama|Romance", 4.02, 155, 129, "0414387", "4348", ["period piece", "jane austen", "romance"]),
    (132, "The Notebook (2004)", "Drama|Romance", 3.85, 195, 123, "0332280", "11036", ["tearjerker", "romance", "classic"]),
    (133, "Titanic (1997)", "Drama|Romance", 3.92, 270, 194, "0120338", "597", ["epic", "disaster", "romance"]),
    (134, "500 Days of Summer (2009)", "Comedy|Drama|Romance", 3.92, 165, 95, "1022603", "19913", ["indie", "soundtrack", "romance"]),
    (135, "Her (2013)", "Drama|Romance|Sci-Fi", 4.10, 170, 126, "1798709", "152601", ["artificial intelligence", "loneliness", "romance"]),
    (136, "When Harry Met Sally... (1989)", "Comedy|Romance", 4.04, 175, 95, "0098635", "639", ["new york", "dialogue", "rom-com"]),
    (137, "Notting Hill (1999)", "Comedy|Romance", 3.78, 155, 124, "0125439", "509", ["british", "london", "rom-com"]),
    (138, "Crazy Rich Asians (2018)", "Comedy|Drama|Romance", 3.74, 145, 120, "3104988", "455207", ["rom-com", "singapore", "family"]),
    (139, "Monty Python and the Holy Grail (1975)", "Adventure|Comedy|Fantasy", 4.20, 225, 91, "0071853", "762", ["british", "absurd", "cult"]),
    (140, "The Big Lebowski (1998)", "Comedy|Crime", 4.14, 215, 117, "0118715", "115", ["coen brothers", "cult", "bowling"]),
    (141, "Ferris Bueller's Day Off (1986)", "Comedy", 4.02, 190, 103, "0091042", "9377", ["80s", "teen", "classic"]),
    (142, "The Princess Bride (1987)", "Action|Adventure|Comedy|Fantasy|Romance", 4.22, 230, 98, "0093779", "2493", ["fairy tale", "quotable", "classic"]),
    (143, "Back to the Future (1985)", "Adventure|Comedy|Sci-Fi", 4.24, 265, 116, "0088763", "105", ["time travel", "80s", "classic"]),
    (144, "Shaun of the Dead (2004)", "Comedy|Horror", 4.02, 180, 99, "0365748", "747", ["zombies", "british", "parody"]),
    (145, "Hot Fuzz (2007)", "Action|Comedy|Crime|Mystery", 4.06, 175, 121, "0425112", "4638", ["british", "parody", "action comedy"]),
    (146, "Mean Girls (2004)", "Comedy", 3.84, 185, 97, "0377092", "10625", ["high school", "quotable", "teen"]),
    (147, "Step Brothers (2008)", "Comedy", 3.66, 160, 98, "0838283", "12133", ["slapstick", "funny", "buddy comedy"]),
    (148, "Dumb and Dumber (1994)", "Adventure|Comedy", 3.70, 185, 107, "0109686", "8467", ["slapstick", "road trip", "90s"]),
    (149, "The Intouchables (2011)", "Comedy|Drama", 4.24, 180, 112, "1675434", "77338", ["french", "heartwarming", "friendship"]),
    (150, "Little Miss Sunshine (2006)", "Adventure|Comedy|Drama", 4.04, 165, 101, "0449059", "773", ["road trip", "indie", "family"]),

    # Family 6: Horror & Supernatural
    (151, "The Shining (1980)", "Horror|Thriller", 4.22, 230, 146, "0081505", "694", ["kubrick", "hotel", "psychological horror"]),
    (152, "The Exorcist (1973)", "Horror|Mystery", 4.06, 185, 122, "0070047", "9552", ["possession", "classic horror", "scary"]),
    (153, "Get Out (2017)", "Horror|Mystery|Thriller", 4.08, 200, 104, "5052448", "419430", ["social horror", "twist", "suspense"]),
    (154, "Hereditary (2018)", "Drama|Horror|Mystery|Thriller", 3.94, 155, 127, "7784604", "493922", ["a24", "disturbing", "occult"]),
    (155, "Midsommar (2019)", "Drama|Horror|Mystery", 3.82, 145, 148, "8772262", "530385", ["a24", "folk horror", "daylight"]),
    (156, "A Quiet Place (2018)", "Drama|Horror|Sci-Fi|Thriller", 3.92, 175, 90, "6644200", "447332", ["monsters", "silence", "tense"]),
    (157, "The Conjuring (2013)", "Horror|Mystery|Thriller", 3.86, 180, 112, "1457767", "138843", ["haunted house", "supernatural", "scary"]),
    (158, "The Thing (1982)", "Action|Horror|Sci-Fi|Thriller", 4.18, 175, 109, "0084787", "1091", ["antarctica", "paranoia", "practical effects"]),
    (159, "Psycho (1960)", "Crime|Horror|Mystery|Thriller", 4.24, 195, 109, "0054215", "539", ["hitchcock", "classic", "twist"]),
    (160, "Halloween (1978)", "Horror|Thriller", 3.92, 165, 91, "0077651", "948", ["slasher", "classic horror", "suspense"]),
    (161, "Scream (1996)", "Comedy|Horror|Mystery|Thriller", 3.82, 170, 111, "0117571", "4232", ["slasher", "meta", "90s"]),
    (162, "The Babadook (2014)", "Drama|Horror|Thriller", 3.74, 125, 94, "2321549", "242224", ["grief", "psychological horror", "indie"]),
    (163, "It Follows (2014)", "Horror|Mystery|Thriller", 3.76, 130, 100, "3235888", "270303", ["synth soundtrack", "dread", "indie"]),
    (164, "The Witch (2015)", "Drama|Horror|Mystery", 3.80, 135, 92, "4263482", "310131", ["a24", "folk horror", "atmospheric"]),
    (165, "28 Days Later (2002)", "Action|Horror|Sci-Fi", 3.94, 175, 113, "0289043", "170", ["zombies", "london", "gritty"]),
    (166, "Train to Busan (2016)", "Action|Horror|Thriller", 4.02, 160, 118, "5700672", "396535", ["korean", "zombies", "intense"]),
    (167, "The Cabin in the Woods (2011)", "Comedy|Horror|Sci-Fi|Thriller", 3.86, 155, 95, "1259521", "22970", ["meta", "twist", "horror comedy"]),
    (168, "Saw (2004)", "Horror|Mystery|Thriller", 3.72, 170, 103, "0387564", "176", ["twist", "survival", "gritty"]),
    (169, "Insidious (2010)", "Fantasy|Horror|Thriller", 3.64, 145, 103, "1591095", "49018", ["supernatural", "jump scares", "haunted"]),
    (170, "The Blair Witch Project (1999)", "Drama|Horror|Thriller", 3.45, 160, 81, "0185937", "2667", ["found footage", "woods", "indie"]),

    # Family 7: Documentaries & Niche/Indies (Lower popularity, distinct profiles)
    (171, "Free Solo (2018)", "Documentary", 4.18, 95, 100, "7775622", "515042", ["climbing", "tense", "oscar winner"]),
    (172, "Jiro Dreams of Sushi (2011)", "Documentary", 4.08, 85, 81, "1772925", "87502", ["food", "japan", "craftsmanship"]),
    (173, "Won't You Be My Neighbor? (2018)", "Documentary", 4.16, 80, 94, "7681902", "490003", ["heartwarming", "biopic", "television"]),
    (174, "13th (2016)", "Documentary", 4.12, 75, 100, "5895028", "407806", ["social justice", "history", "politics"]),
    (175, "March of the Penguins (2005)", "Documentary", 3.88, 95, 80, "0428803", "1667", ["nature", "antarctica", "wildlife"]),
    (176, "Bowling for Columbine (2002)", "Documentary", 3.92, 105, 120, "0310793", "1430", ["politics", "america", "social commentary"]),
    (177, "Exit Through the Gift Shop (2010)", "Comedy|Documentary", 4.02, 90, 87, "1587707", "39452", ["street art", "banksy", "satire"]),
    (178, "Senna (2010)", "Documentary", 4.24, 85, 106, "1424432", "58496", ["racing", "formula 1", "emotional"]),
    (179, "My Octopus Teacher (2020)", "Documentary", 4.06, 90, 85, "12888462", "682110", ["nature", "ocean", "heartwarming"]),
    (180, "Searching for Sugar Man (2012)", "Documentary", 4.14, 75, 86, "2125608", "84334", ["music", "mystery", "inspiring"]),

    # Family 8: Action/Adventure & Western Classics
    (181, "Raiders of the Lost Ark (1981)", "Action|Adventure", 4.26, 260, 115, "0082971", "85", ["indiana jones", "adventure", "classic"]),
    (182, "Indiana Jones and the Last Crusade (1989)", "Action|Adventure", 4.18, 225, 127, "0097576", "89", ["indiana jones", "adventure", "fun"]),
    (183, "Die Hard (1988)", "Action|Crime|Thriller", 4.16, 235, 132, "0095016", "562", ["christmas", "action", "classic"]),
    (184, "John Wick (2014)", "Action|Thriller", 4.02, 210, 101, "2911666", "245891", ["assassin", "stylish", "martial arts"]),
    (185, "Casino Royale (2006)", "Action|Adventure|Thriller", 4.06, 200, 144, "0381061", "36557", ["james bond", "espionage", "poker"]),
    (186, "Skyfall (2012)", "Action|Adventure|Thriller", 3.96, 195, 143, "1074638", "37724", ["james bond", "cinematography", "espionage"]),
    (187, "Mission: Impossible - Fallout (2018)", "Action|Adventure|Thriller", 4.04, 175, 147, "4912910", "353081", ["stunts", "espionage", "action"]),
    (188, "The Bourne Identity (2002)", "Action|Mystery|Thriller", 3.98, 195, 119, "0258463", "2501", ["amnesia", "espionage", "action"]),
    (189, "Pirates of the Caribbean: The Curse of the Black Pearl (2003)", "Action|Adventure|Comedy|Fantasy", 4.05, 245, 143, "0325980", "22", ["pirates", "fun", "adventure"]),
    (190, "The Good, the Bad and the Ugly (1966)", "Action|Adventure|Western", 4.36, 200, 178, "0060196", "429", ["spaghetti western", "soundtrack", "classic"]),
    (191, "Once Upon a Time in the West (1968)", "Action|Drama|Western", 4.26, 145, 165, "0064116", "335", ["western", "epic", "classic"]),
    (192, "Unforgiven (1992)", "Drama|Western", 4.16, 155, 130, "0105695", "33", ["western", "clint eastwood", "oscar winner"]),
    (193, "Top Gun: Maverick (2022)", "Action|Drama", 4.18, 205, 130, "1745960", "361743", ["aviation", "nostalgia", "blockbuster"]),
    (194, "Kill Bill: Vol. 1 (2003)", "Action|Crime|Thriller", 4.08, 210, 111, "0266697", "24", ["tarantino", "martial arts", "revenge"]),
    (195, "Crouching Tiger, Hidden Dragon (2000)", "Action|Drama|Romance", 4.02, 165, 120, "0190332", "146", ["martial arts", "poetic", "epic"]),
    (196, "Seven Samurai (1954)", "Action|Adventure|Drama", 4.38, 155, 207, "0047478", "346", ["kurosawa", "samurai", "classic"]),
    (197, "Jaws (1975)", "Action|Horror", 4.12, 215, 124, "0073195", "578", ["shark", "suspense", "classic"]),
    (198, "The Mummy (1999)", "Action|Adventure|Comedy|Fantasy|Horror", 3.74, 185, 124, "0120616", "564", ["egypt", "adventure", "fun"]),
    (199, "Speed (1994)", "Action|Romance|Thriller", 3.78, 175, 116, "0111257", "1637", ["bus", "90s", "tense"]),
    (200, "Transformers (2007)", "Action|Sci-Fi|Thriller", 3.35, 180, 144, "0418279", "1858", ["robots", "explosions", "blockbuster"]),
]


def seed_movielens_csvs(datasets_dir: Path, force: bool = False) -> dict:
    """Create MovieLens-formatted CSV files (movies.csv, ratings.csv, tags.csv, links.csv)."""
    datasets_dir.mkdir(parents=True, exist_ok=True)
    movies_path = datasets_dir / "movies.csv"
    ratings_path = datasets_dir / "ratings.csv"
    tags_path = datasets_dir / "tags.csv"
    links_path = datasets_dir / "links.csv"

    if not force and movies_path.exists() and ratings_path.exists():
        return {
            "seeded": False,
            "message": "Dataset CSVs already exist",
            "movies": int(len(pd.read_csv(movies_path))),
            "ratings": int(len(pd.read_csv(ratings_path))),
        }

    rng = np.random.default_rng(42)

    movies_rows = []
    links_rows = []
    ratings_rows = []
    tags_rows = []

    base_timestamp = 1500000000

    for m_id, title, genres, mean_r, pop, _runtime, imdb_id, tmdb_id, tag_list in CURATED_MOVIES:
        movies_rows.append({"movieId": m_id, "title": title, "genres": genres})
        links_rows.append({"movieId": m_id, "imdbId": imdb_id, "tmdbId": tmdb_id})

        # Generate realistic half-star ratings (0.5 to 5.0) matching movie popularity & quality
        n_ratings = max(12, int(pop * 0.25))
        user_ids = rng.choice(np.arange(1, 301), size=min(n_ratings, 300), replace=False)
        raw_scores = rng.normal(loc=mean_r, scale=0.68, size=len(user_ids))
        quantized = np.clip(np.round(raw_scores * 2) / 2, 0.5, 5.0)
        timestamps = rng.integers(base_timestamp - 250000000, base_timestamp + 100000000, size=len(user_ids))

        for u_id, score, ts in zip(user_ids, quantized, timestamps):
            ratings_rows.append({
                "userId": int(u_id),
                "movieId": int(m_id),
                "rating": float(score),
                "timestamp": int(ts),
            })

        for idx, tag in enumerate(tag_list):
            tags_rows.append({
                "userId": int((m_id * 7 + idx * 13) % 100 + 1),
                "movieId": int(m_id),
                "tag": tag,
                "timestamp": int(base_timestamp + m_id * 1000 + idx * 500),
            })

    pd.DataFrame(movies_rows).to_csv(movies_path, index=False)
    pd.DataFrame(ratings_rows).to_csv(ratings_path, index=False)
    pd.DataFrame(tags_rows).to_csv(tags_path, index=False)
    pd.DataFrame(links_rows).to_csv(links_path, index=False)

    return {
        "seeded": True,
        "movies": len(movies_rows),
        "ratings": len(ratings_rows),
        "tags": len(tags_rows),
        "links": len(links_rows),
    }


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent.parent
    result = seed_movielens_csvs(root / "storage" / "app" / "datasets", force=True)
    print("Seeded MovieLens CSVs:", result)
