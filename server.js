const http = require('http')
const querystring = require('querystring')
const mongodb = require('mongodb')
const fs = require('fs')
require('dotenv').config()

const client = new mongodb.MongoClient(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 7500, connectTimeoutMS: 7500
})

// Importing and Creating a Google Gen AI object
const { GoogleGenAI } = require("@google/genai")
const { json } = require('stream/consumers')

const aiObj = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
})

// Creating a function to Call Gemini
async function callGemini(code){
  try{
    const response = await aiObj.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: 'Analyze the following code and return a fixed VALID JSON\
      string as a output. JSON output format is given below:\
      {bugs:"",progLang:"",review:"",recommendedFixes:"",codeQuality:""}\
      If there are no errors you can give like no errors like in bugs field\
      No bugs found like that\
      Users may share only a part of the code. So ensure that you check the bugs only within that code.\
      Don\'t include not including header files as bugs unless the user gives the code in which\
      some of the header files are there.\
      In review you can add like ensure whether the header files e.g. #include <stdio.h> are added like that.\
      progLang can be maximum one or two words like e.g. C, C++, Python, Java etc.,\
      Code quality can also be only 1-2 words maximum like e.g., Good, Poor, Excellent etc.,\
      You can give multi line output as well.\
      Like for example, if multiple bugs are there then you can display them like line by line in the json string.\
      ==================================================================\
      Code:'+code
    })
    return response.text // Returns the text that is given as output
  }
  catch(err){
    return null
  }
}

async function connectDB(){
  try{
    await client.connect()
    console.log("Connected successfully")

    // Create the needed databases and collections
    const db1 = client.db("Feedback")
    const fb = db1.collection("feedback")

    const db2 = client.db("Analytics")
    const ab = db2.collection("analytics")
    
    // Start the HTTP Server
    
    http.createServer((req, res)=>{
      const method = req.method
      const url = req.url

      if(url === '/'){
        res.writeHead(301, {'Location': '/home'})
        return res.end();
      }
      else if(url === '/home'){
        res.writeHead(200, {"content-type": 'text/html'})
        fs.createReadStream('./index.html').pipe(res)
      }
      else if(url === '/help'){
        res.writeHead(200, {"content-type": 'text/html'})
        fs.createReadStream('./help.html').pipe(res)
      }
      else if(url === '/style.css'){
        res.writeHead(200, {"content-type": 'text/css'})
        fs.createReadStream('./style.css').pipe(res)
      }
      else if(url === '/script.js'){
        res.writeHead(200, {"content-type": 'application/javascript'})
        fs.createReadStream('./script.js').pipe(res)
      }
      else if(method === 'POST' && url === '/feedback'){
        try{
          let body = ""
          req.on("data",(chunk)=>{
            body+=chunk
          })
          req.on("end", async()=>{
            try{
              let data = querystring.parse(body)
              let feedback = data.feedback
              if(feedback.trim().length<=0){
                res.writeHead(400, {'content-type': 'text/plain'})
                res.end()
                return
              }
              else if(feedback.length>1000){
                res.writeHead(413, {'content-type': 'text/plain'})
                res.end()
                return
              }
              else{
                await fb.insertOne({feedback: feedback})
                res.writeHead(200, {'content-type': 'text/plain'})
                res.end()
                return
              }
            }
            catch(err){
              res.writeHead(500, {'content-type': 'text/plain'})
              res.end()
              return
            }
          })
        }
        catch(err){
          res.writeHead(500, {'content-type': 'text/plain'})
          res.end()
          return
        }
      }
      else if(method === 'POST' && url === '/getReview'){
        try{
          let body = ""
          req.on('data',(chunk)=>{
            body+=chunk
          })
          req.on("end", async()=>{
            try{
              let data = querystring.parse(body)
              let code = data.code

              if(code.trim().length<=0){
                res.writeHead(400, {'content-type': 'text/plain'})
                res.end()
                return
              }
              else if(code.length>10250){
                res.writeHead(413, {'content-type': 'text/plain'})
                res.end()
                return
              }
              else{
                  // Call Gemini AI
                  let stringval = await callGemini(code)
                  
                  let jsonObj = JSON.parse(stringval)
                  
                  await ab.updateOne({param: "codeReviewsGenerated"}, {$inc: {count: 1}}, {upsert: true})
                  res.writeHead(200, {'content-type': 'application/json'})
                  res.end(JSON.stringify(jsonObj))
                  return
              }
            }
            catch(err){
                res.writeHead(500, {'content-type': 'text/plain'})
                res.end()
                return
            }
          })
        }
        catch(err){
          res.writeHead(500, {'content-type': 'text/plain'})
          res.end()
          return
        }
      }
      else{
        res.writeHead(404, {"content-type": 'text/html'})
        fs.createReadStream('./pageNotFound.html').pipe(res)
      }
    }).listen(process.env.PORT, ()=>{
      console.log("Server is listening")
    })
  }
  catch(err){
    console.log("Connection error: "+err)
  }
}

connectDB()