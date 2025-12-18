require('dotenv').config()
const { MongoClient } = require('mongodb')
const axios = require('axios')

const mongoUri = process.env.MONGO_URI

async function seedProducts() {
  const client = new MongoClient(mongoUri)

  try {
    // Connexion à MongoDB
    await client.connect()
    console.log("Connecté à MongoDB pour le seeding")

    const db = client.db() 
    const productsCollection = db.collection('products')

    // Supprimer la collection existante
    await productsCollection.deleteMany({})
    console.log("Collection 'products' supprimée")

    // Récupérer les produits depuis l'API
    const response = await axios.get('https://dummyjson.com/products')
    const products = response.data.products
    console.log(`${products.length} produits récupérés depuis l'API`)

    // Insérer les produits
    await productsCollection.insertMany(products)
    console.log("Produits insérés dans MongoDB")

  } catch (error) {
    console.error("Erreur lors du seeding :", error)
  } finally {
    await client.close()
    console.log("Connexion MongoDB fermée")
  }
}

// Exécution du seed
seedProducts()
