/*
 Modified js/page_admin.js
 - integrates DiscountsManager
 - adds discount button handlers on admin page
 - applies discounts visually when updating prices
*/

var prices = new Prices()
refresh_period = 60
var indexes = new Indexes(refresh_period)
var sales = new Sales()

var discounts = new DiscountsManager()

function start_from_nothing(){
    indexes.new(false)
    prices.set_default()
    init()
}

function reload(){
    indexes.load(data_get_information("indexes"))
    prices.load(data_get_information("prices"))
    sales.load(data_get_information("sales"))
    try{
        const ds = data_get_information("discounts")
        if(ds){
            discounts.loadFromObject(ds)
        }
    }catch(e){}
}

function init(){
    for(let trigram in sale_buttons){
        sale_buttons[trigram].dom.removeAttribute("disabled")
    }

    x = setInterval(() => {
        if(indexes.is_time_for_next()){
            new_interval()
        }
        update_countdown_new_price()
    }, (1000));

    data_upload("indexes", indexes)
    data_upload("prices", prices)
    data_upload("is_krach", false)
    data_upload("discounts", discounts.toPlainObject())
    discounts.saveToLocalStorage()

    setInterval(() => {
        discounts.cleanup()
        data_upload("discounts", discounts.toPlainObject())
        for(let trigram in sale_buttons){
            const d = discounts.get(trigram)
            if(d){
                sale_buttons[trigram].showDiscount(d.percent, d.expiry)
            } else {
                sale_buttons[trigram].clearDisplayedDiscount()
            }
        }
    }, 1000)
}

function new_interval(set_krach = null){
    indexes.end()
    indexes.new(set_krach)

    if(indexes.is_krach()){
        krach_prices = prices.krach()
        prices.append(krach_prices)
    } else {
        new_sales_start = indexes.last_non_krach_party_index()[0]
        new_sales = sales.since(new_sales_start)
        new_prices = prices.compute_new_prices(new_sales, indexes, default_prices)
        prices.append(new_prices)
    }

    data_upload("sales", sales)
    data_upload("indexes", indexes)
    data_upload("prices", prices)
    data_upload("is_krach", indexes.is_krach())
    update_sales(prices.last(indexes))
}

function update_sales(new_price){
	for(let drink in new_price){
		sale_buttons[drink].update_dom(new_price[drink])
        // if discount active, show it visually
        const d = discounts.get(drink)
        if(d){
            sale_buttons[drink].showDiscount(d.percent, d.expiry)
        } else {
            sale_buttons[drink].clearDisplayedDiscount()
        }
	}
}

// build up the admin interface
let el_drinks = document.getElementById("drinks");
var sale_buttons = {}
for(let trigram in default_prices){
	let fullname = default_prices[trigram]["full_name"]
	let initial_price = default_prices[trigram]["initial_price"]
	let colour = default_prices[trigram]["colour"]

	let bouton = new SaleButton(trigram, fullname, initial_price, colour)
	sale_buttons[trigram] = bouton

	el_drinks.appendChild(bouton.html())
}

for(let trigram in sale_buttons){
    // main sale click
    sale_buttons[trigram].dom.addEventListener('click', function(e) {
        // don't trigger sale when discount button clicked
        if(e.target && e.target.classList && e.target.classList.contains('discount_button')) return

        let actual_price = sale_buttons[trigram].actual_price
		sales.new(trigram, actual_price)

        new_sale_animation(default_prices[trigram]["colour"], actual_price)
        sale_buttons[trigram].add_counter(trigram)
        data_upload("new_sale", [default_prices[trigram]["colour"], actual_price])
	})

    // discount button click -> show modal
    const discBtn = sale_buttons[trigram].dom.querySelector('.discount_button')
    if(discBtn){
        discBtn.addEventListener('click', (ev) => {
            ev.stopPropagation()
            showDiscountModal(trigram)
        })
    }
}

// modal handling
function showDiscountModal(trigram){
    const modal = document.getElementById('discount_modal')
    modal.style.display = 'block'
    modal.setAttribute('data-trigram', trigram)
    modal.querySelector('.modal_trigram').innerText = trigram
    // fill defaults
    modal.querySelector('#discount_percent').value = ''
    modal.querySelector('#discount_duration').value = 5
}

function hideDiscountModal(){
    const modal = document.getElementById('discount_modal')
    modal.style.display = 'none'
    modal.removeAttribute('data-trigram')
}

document.addEventListener('DOMContentLoaded', () => {
    // wire modal action buttons
    const modal = document.getElementById('discount_modal')
    if(modal){
        modal.querySelector('#discount_apply').addEventListener('click', () => {
            const trigram = modal.getAttribute('data-trigram')
            const percent = Number(modal.querySelector('#discount_percent').value || 0)
            const durationMinutes = Number(modal.querySelector('#discount_duration').value || 0)
            if(!trigram || percent <= 0 || durationMinutes <= 0) {
                alert("Please set percent > 0 and duration > 0")
                return
            }
            const durationSeconds = Math.round(durationMinutes * 60)
            discounts.start(trigram, percent, durationSeconds)
            data_upload("discounts", discounts.toPlainObject())
            discounts.saveToLocalStorage()
            if(sale_buttons[trigram]) sale_buttons[trigram].showDiscount(percent, Date.now() + durationSeconds*1000)
            hideDiscountModal()
        })
        modal.querySelector('#discount_cancel').addEventListener('click', () => {
            const trigram = modal.getAttribute('data-trigram')
            if(trigram){
                discounts.cancel(trigram)
                data_upload("discounts", discounts.toPlainObject())
                if(sale_buttons[trigram]) sale_buttons[trigram].clearDisplayedDiscount()
            }
            hideDiscountModal()
        })
        modal.querySelector('#discount_close').addEventListener('click', () => {
            hideDiscountModal()
        })
    }
})

countdown_new_price_el = document.getElementById("remaining_time_til_new_prices")
function update_countdown_new_price(){
    countdown_new_price_el.innerText = indexes.time_until_next()
}

// handles krach
html_el = document.getElementsByTagName("html")[0]
krach_button = document.getElementById("krach")
krach_button.addEventListener('click', () => {
    if(indexes.is_krach()){
        new_interval(false)
        html_el.classList.remove("active_krach")
    } else {
        new_interval(true)
        html_el.classList.add("active_krach")
    }
})
