import json
M={
"phalke":("Dadasaheb Phalke portraits",[("ph_01_film_strip","Phalke.jpg"),("ph_02_portrait_1918","Mr D G Phalke.jpg"),("ph_03","D G Phalke.jpg")]),
"salunke":("Anna Salunke stills",[("sa_01_taramati","Anna Salunke.jpg"),("sa_02_lanka_dahan","Salunke in Lanka Dahan (1917 film).JPG"),("sa_03_ld_still","Lanka Dahan 1917 film (1).jpg")]),
"film_stills":("Raja Harishchandra 1913 stills",[("fs_01_scene","A scene from film, Raja Harishchandra (1913).jpg"),("fs_02_scene","A scene from film, Raja Harishchandra, 1913.jpg"),("fs_03_poster","Publicity poster for film, Raja Harishchandra (1913).jpg"),("fs_04_taramati","Raja Harischandra (1913 film).JPG"),("fs_05_court","Raja Harischandra (Cinema 1913) (Indian) (3109257417).jpg"),("fs_06_forest","Raja Harishchandra scene\u2014Taramati and Harishchandra.jpg")]),
"camera":("Hand-crank cameras and film",[("cam_01_bh_berlin","Filmmuseum Berlin - Bell and Howell Camera.jpg"),("cam_02_bh2709","Debbie Reynolds Auction - Bell & Howell 2709 camera.jpg"),("cam_03_ponting","Ponting Cinematographs the Bow of the Terra Nova.jpg"),("cam_04_film","35 mm Kodak film negative held between fingers.jpeg")]),
"street":("Bombay c1900-1919",[("st_01_pearl_1912","Street of the Pearl Dealers in Bombay in 1912.jpg"),("st_02_vt","Victoria Terminus, Bombay (c. 1900).jpg"),("st_03_rajabai_1919","View of Bombay from Rajabai Tower 1919.jpg"),("st_04_tram","BEST-early-trams.jpg"),("st_05_bazaar","Bombay-bazaar.jpg"),("st_06_bazaar","Mumbai-bazaar 0.jpg"),("st_07_bara","Bara Bazaar, Mumbai.jpg"),("st_08_girgaum","Bombay. Girgaum Road LCCN2017658171.jpg"),("st_09_crawford","Crawford Market, Bombay.jpg"),("st_10_water","Women carrying water in metal pots on their head, Bombay in the early 1900s.jpg")]),
"dress":("Dress, barber",[("dr_01_brahmin","Brahmin-astrologer.jpg"),("dr_02_barber","-Indian Barber- MET DP111347.jpg")]),
"cinema_hall":("Musicians",[("ch_01_kirtan","Photograph of the kirtan jatha of Bhai Kalu Rababi, ca.1900\u201330.jpg")]),
"stage":("Bal Gandharva",[("bg_01","Bal Gandharva.jpg"),("bg_02","Bal Gandharv.jpg"),("bg_03","Portrate of Balgandharv.jpg")]),
}
for t,(h,its) in M.items():
    json.dump({"header":h,"items":[{"name":n+".jpg","title":"File:"+f,"shows":""} for n,f in its]},open(f"tools/manifests/{t}.json","w",encoding="utf-8"),indent=1)
