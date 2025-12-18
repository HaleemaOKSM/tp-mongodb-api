const express = require('express')
const router = express.Router()

// Route GET /api/products
router.get('/', async (req, res) => {
  const db = req.app.locals.db
  const productsCollection = db.collection('products')

  try {
    // --- 1. Extraire les paramètres de requête ---
    let { page = 1, limit = 10, category, search, sort } = req.query

    page = parseInt(page)
    limit = parseInt(limit)

    // --- 2. Construire le filtre MongoDB ---
    const filter = {}

    if (category) {
      filter.category = category
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ]
    }

    // --- 3. Construire l'objet de tri ---
    let sortObj = {}
    if (sort) {
      const direction = sort.startsWith('-') ? -1 : 1
      const field = sort.replace('-', '')
      sortObj[field] = direction
    }

    // --- 4. Pagination ---
    const skip = (page - 1) * limit

    // --- 5. Exécuter la requête paginée ---
    const products = await productsCollection
      .find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .toArray()

    // --- 6. Nombre total de documents correspondants ---
    const totalProducts = await productsCollection.countDocuments(filter)
    const totalPages = Math.ceil(totalProducts / limit)

    // --- 7. Réponse JSON ---
    res.json({
      page,
      limit,
      totalProducts,
      totalPages,
      products
    })
  } catch (error) {
    console.error("Erreur /api/products :", error)
    res.status(500).json({ error: "Une erreur est survenue" })
  }
})


router.get('/stats', async (req, res) => {
  const db = req.app.locals.db
  const productsCollection = db.collection('products')

  try {
    /* ===============================
       Exercice 6.1
       Statistiques par catégorie
    =============================== */
    const statsByCategory = await productsCollection.aggregate([
      {
        $group: {
          _id: "$category",
          totalProducts: { $sum: 1 },
          averagePrice: { $avg: "$price" },
          maxPrice: { $max: "$price" },
          minPrice: { $min: "$price" }
        }
      },
      { $sort: { averagePrice: -1 } },
      {
        $project: {
          _id: 0,
          categoryName: "$_id",
          totalProducts: 1,
          averagePrice: { $round: ["$averagePrice", 2] },
          maxPrice: 1,
          minPrice: 1
        }
      }
    ]).toArray()

    /* ===============================
       Exercice 6.2
       Top 5 produits bien notés
    =============================== */
    const topRatedProducts = await productsCollection.aggregate([
      { $match: { price: { $gt: 500 } } },
      { $sort: { rating: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          title: 1,
          price: 1,
          rating: 1
        }
      }
    ]).toArray()

    /* ===============================
       Exercice 6.3
       Stock et valeur totale par marque
    =============================== */
    const stockByBrand = await productsCollection.aggregate([
      {
        $group: {
          _id: "$brand",
          totalStock: { $sum: "$stock" },
          totalValue: {
            $sum: { $multiply: ["$price", "$stock"] }
          }
        }
      },
      {
        $project: {
          _id: 0,
          brand: "$_id",
          totalStock: 1,
          totalValue: { $round: ["$totalValue", 2] }
        }
      }
    ]).toArray()

    /* ===============================
       Réponse finale
    =============================== */
    res.json({
      statsByCategory,
      topRatedProducts,
      stockByBrand
    })

  } catch (error) {
    console.error("Erreur stats produits :", error)
    res.status(500).json({ error: "Erreur lors du calcul des statistiques" })
  }
})


module.exports = router
