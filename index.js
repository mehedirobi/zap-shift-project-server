const express = require('express');
const cors = require('cors');
const app = express();
const stripe = require('stripe')(process.env.STRIPE_SECRET);

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config();

const port = process.env.PORT || 3000;

// middleware
app.use(express.json());
app.use(cors());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.dy2dskh.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const db = client.db('zap_shift_db');
    const parcelsconnection = db.collection('parcels');

    // Parcel api
    app.get('/parcels', async(req, res) => {
      const query = {};
      const {email} = req.query;
      if(email) {
        query.senderEmail = email;
      }
      const options = {sort: {createDate: -1}}
      const cursor = parcelsconnection.find(query, options);
      const result = await cursor.toArray();
      res.send(result)
    })

    app.get('/parcels/:id', async(req, res) => {
      const id = req.params.id;
      const query = {_id: new ObjectId(id)}
      const result = await parcelsconnection.findOne(query);
      res.send(result)
      
    })

    app.post('/parcels', async(req, res) => {
      const parcel = req.body;
      parcel.createDate = new Date();
      const result = await parcelsconnection.insertOne(parcel);
      res.send(result);
      
    })

    app.delete('/parcels/:id', async(req, res) =>{
      const id = req.params.id;
      const query = {_id: new ObjectId(id)}
      const result = await parcelsconnection.deleteOne(query)
      res.send(result)
    })

    // Payment related api
app.post('/create-checkout-session', async (req, res) => {
  try {
    const paymentInfo = req.body;

    const YOUR_DOMAIN = "http://localhost:5173"; // change kore nibe

    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data:{
            currency: 'USD',
            unit_amout: 1500,
            product_data:{
              name: paymentInfo.parcelName
            }
          },
          
          quantity: 1,
        },
      ],
      customer_email: paymentInfo.senderEmail,
      mode: 'payment',
      success_url: `${process.env.SIDE_DOMAIN}/dashboard/payment-success`,
      cancel_url: `${YOUR_DOMAIN}?canceled=true`,
    });

    res.redirect(303, session.url);

  } catch (error) {
    res.status(500).send(error.message);
  }
});


    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('Zap shifting is running')
});

app.listen(port, () => {
  console.log(`Zap shiftinh is running on port ${port}`);
});
