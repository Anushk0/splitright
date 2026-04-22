# SplitRight 💸

SplitRight is a microservices-based expense splitting platform built using Spring Boot, Kafka, and MySQL.

## 🚀 Features
- Add and track expenses
- Automatic debt settlement
- Event-driven architecture using Kafka
- JWT-based authentication
- API Gateway routing
- Service discovery using Eureka

## 🧠 Architecture
- User Service (Auth + Groups)
- Expense Service (Records expenses)
- Settlement Service (Calculates debts)
- API Gateway
- Eureka Server

## 🔄 Flow
1. User adds expense
2. Expense Service saves it
3. Kafka event is published
4. Settlement Service consumes event
5. Debts are recalculated

## ⚙️ Tech Stack
- Java 17 / Spring Boot
- MySQL
- Apache Kafka
- Eureka
- Spring Cloud Gateway
- JWT Authentication

## 🔥 Key Concepts
- Event-driven architecture
- Database per service
- Greedy algorithm for debt simplification
- Fault tolerance using Kafka

## 🧪 Running the Project
```bash
docker-compose up
