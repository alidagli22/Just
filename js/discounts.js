/*
  js/discounts.js
  Simple DiscountsManager: keeps discounts in memory and localStorage.
  Key in localStorage: sma_discounts_v1
*/
class DiscountsManager {
    constructor(){
        this.map = {} // trigram -> { percent: number, expiry: timestamp_ms }
        this.LS_KEY = "sma_discounts_v1"
        this.loadFromLocalStorage()
    }

    start(trigram, percent, durationSeconds){
        const expiry = Date.now() + durationSeconds * 1000
        this.map[trigram] = { percent: Number(percent), expiry: Number(expiry) }
        this.saveToLocalStorage()
    }

    cancel(trigram){
        if(this.map[trigram]){
            delete this.map[trigram]
            this.saveToLocalStorage()
        }
    }

    get(trigram){
        const d = this.map[trigram]
        if(!d) return null
        if(d.expiry <= Date.now()){
            // expired: cleanup
            delete this.map[trigram]
            this.saveToLocalStorage()
            return null
        }
        return d
    }

    all(){
        return Object.assign({}, this.map)
    }

    cleanup(){
        let changed = false
        const now = Date.now()
        for(const t in this.map){
            if(this.map[t].expiry <= now){
                delete this.map[t]
                changed = true
            }
        }
        if(changed) this.saveToLocalStorage()
    }

    saveToLocalStorage(){
        try{
            localStorage.setItem(this.LS_KEY, JSON.stringify(this.map))
        }catch(e){
            console.warn("Could not save discounts to localStorage", e)
        }
    }

    loadFromLocalStorage(){
        try{
            const raw = localStorage.getItem(this.LS_KEY)
            if(raw){
                const parsed = JSON.parse(raw)
                const now = Date.now()
                for(const t in parsed){
                    if(parsed[t].expiry > now){
                        this.map[t] = parsed[t]
                    }
                }
                this.saveToLocalStorage()
            }
        }catch(e){
            console.warn("Could not load discounts from localStorage", e)
            this.map = {}
        }
    }

    toPlainObject(){
        return Object.assign({}, this.map)
    }

    loadFromObject(obj){
        if(!obj) return
        this.map = {}
        const now = Date.now()
        for(const t in obj){
            if(obj[t] && obj[t].expiry > now){
                this.map[t] = { percent: Number(obj[t].percent), expiry: Number(obj[t].expiry) }
            }
        }
        this.saveToLocalStorage()
    }
}
