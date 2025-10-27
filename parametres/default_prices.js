var default_prices = {
    "fcb" : {"initial_price" : 150, "krach_price" : 110, "min_price" : 120, "full_name":"Fıçı Bira 50cl "},
    "bcks" : {"initial_price" : 250, "krach_price" : 200, "min_price" : 210, "full_name":"Becks"},
    "bud" : {"initial_price" : 250, "krach_price" : 200, "min_price" : 210, "full_name":"Bud "},
    "efss" : {"initial_price" : 145, "krach_price" : 105, "min_price" : 115, "full_name":"Efes Serçe"},
    "tkl" : {"initial_price" : 140, "krach_price" : 110, "min_price" : 120, "full_name":"Tekila Shot"},
    "jgrs" : {"initial_price" : 150, "krach_price" : 120, "min_price" : 130, "full_name":"Jager Meister Shot"},
    "ss" : {"initial_price" : 100, "krach_price" : 80, "min_price" : 90, "full_name":"Suprise Shot"},
    "gint" : {"initial_price" : 350, "krach_price" : 300, "min_price" : 310, "full_name":"Gin Tonik"},
    "vde" : {"initial_price" : 380, "krach_price" : 350, "min_price" : 360, "full_name":"Vodka Enerji"},
    "srp" : {"initial_price" : 280, "krach_price" : 210, "min_price" : 220, "full_name":"Kadeh Şarap"},
    "gnfz" : {"initial_price" : 355, "krach_price" : 305, "min_price" : 310, "full_name":"Gin Fizz"},
    "cblb" : {"initial_price" : 395, "krach_price" : 350, "min_price" : 360, "full_name":"Cuba Libre"},
    
}

compteur = 0
number_of_drinks =  Object.keys(default_prices).length
for(let i in default_prices){
    if(!default_prices[i]["colour"]){
        default_prices[i]["colour"] = "hsl(" + Math.ceil(compteur * 360 / (number_of_drinks+1)) + ", 90%, 60%)";
    }
    compteur += 1
}
