const fs = require('fs');

const OFFICIAL_FEED_URL = process.env.AFFILIATE_FEED_URL;

async function fetchAndGenerateDeals() {
    if (!OFFICIAL_FEED_URL) {
        console.log("Aucune URL de flux configurée.");
        return;
    }

    try {
        const response = await fetch(OFFICIAL_FEED_URL);
        const rawData = await response.json();

        const verifiedDeals = rawData
            .filter(item => {
                const price = parseFloat(item.search_price);
                const oldPrice = parseFloat(item.rrp_price);
                if (!price || !oldPrice || oldPrice <= price) return false;
                
                const discount = ((oldPrice - price) / oldPrice) * 100;
                return discount >= 20;
            })
            .slice(0, 60)
            .map((item, index) => ({
                id: index + 1,
                title: item.product_name,
                category: detectCategory(item.product_name, item.category_name || ''),
                merchant: item.merchant_name,
                price: parseFloat(item.search_price),
                referencePrice: parseFloat(item.rrp_price),
                image: item.merchant_image_url,
                affiliateUrl: item.aw_deep_link
            }));

        const fileContent = `// Généré automatiquement le ${new Date().toLocaleString('fr-FR')}\nconst DEALS_DATA = ${JSON.stringify(verifiedDeals, null, 4)};`;
        
        fs.writeFileSync('deals.js', fileContent, 'utf8');
        console.log(`Succès : ${verifiedDeals.length} bons plans mis à jour.`);

    } catch (error) {
        console.error("Erreur lors de la mise à jour :", error);
        process.exit(1);
    }
}

function detectCategory(title, rawCat) {
    const text = (title + ' ' + rawCat).toLowerCase();
    
    if (text.match(/veste|pantalon|jean|robe|manteau|pull|sweat|t-shirt|chemise|basket|chaussure|sneakers|short|jupe|sous-vêtement|chaussette|doudoune/)) {
        return 'vetements';
    }
    if (text.match(/pc|écran|casque|ssd|tv|télé|smartphone|iphone|samsung|console|ps5|audio|ordinateur|clavier/)) {
        return 'tech';
    }
    if (text.match(/aspirateur|cafetière|robot|canapé|lampe|matelas|cuisine|jardin|bricolage|perceuse|meuble/)) {
        return 'maison';
    }
    if (text.match(/vélo|tente|fitness|haltère|running|randonnée|camping|trottinette|ballon/)) {
        return 'sport';
    }
    return 'tech';
}

fetchAndGenerateDeals();
