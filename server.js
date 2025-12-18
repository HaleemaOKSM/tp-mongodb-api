require('dotenv').config()
const productsRouter = require('./routes/products')


const express = require('express')
const { MongoClient } = require('mongodb')

const app = express()
const port = process.env.PORT
const mongoUri = process.env.MONGO_URI

// Middleware
app.use(express.json())
app.use('/api/products', productsRouter)


// Connexion MongoDB
const client = new MongoClient(mongoUri)

async function connectDB() {
  try {
    await client.connect()
    console.log("Connecté à MongoDB")

    const db = client.db()
    app.locals.db = db
  } catch (error) {
    console.error(" Erreur de connexion MongoDB :", error)
  }
}

connectDB()

// Route test
app.get('/', (req, res) => {
  res.send('API MongoDB opérationnelle')
})

// Démarrage du serveur
app.listen(port, () => {
  console.log(`Serveur lancé sur http://localhost:${port}`)
})
