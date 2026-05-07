-- MySQL dump 10.13  Distrib 8.0.43, for Win64 (x86_64)
--
-- Host: localhost    Database: schema
-- ------------------------------------------------------
-- Server version	8.0.43

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `appointment`
--

DROP TABLE IF EXISTS `appointment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointment` (
  `Appointment_id` int NOT NULL AUTO_INCREMENT,
  `Patient_id` int DEFAULT NULL,
  `Doctor_id` int DEFAULT NULL,
  `Appointment_datetime` datetime DEFAULT NULL,
  `Status` varchar(50) DEFAULT NULL,
  `Token_number` int DEFAULT NULL,
  `Reason` varchar(255) DEFAULT NULL,
  `Created_at` datetime DEFAULT NULL,
  PRIMARY KEY (`Appointment_id`),
  KEY `fk_appointment_patient` (`Patient_id`),
  KEY `fk_appointment_doctor` (`Doctor_id`),
  CONSTRAINT `fk_appointment_doctor` FOREIGN KEY (`Doctor_id`) REFERENCES `doctors` (`Doctor_id`),
  CONSTRAINT `fk_appointment_patient` FOREIGN KEY (`Patient_id`) REFERENCES `patients` (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointment`
--

LOCK TABLES `appointment` WRITE;
/*!40000 ALTER TABLE `appointment` DISABLE KEYS */;
INSERT INTO `appointment` VALUES (26,10,24,'2025-11-21 12:47:00','Attended',1,'breathing issue','2025-11-21 12:47:36'),(27,12,24,'2025-11-21 13:36:00','Attended',2,'chest pain','2025-11-21 13:36:22'),(28,13,24,'2025-11-21 15:13:00','Attended',3,'hfd','2025-11-21 15:13:06'),(29,14,24,'2025-11-21 16:07:00','Attended',4,'Chest pain','2025-11-21 16:07:58'),(30,17,24,'2025-11-21 21:13:00','Attended',5,'hfd','2025-11-21 21:13:20'),(31,18,24,'2025-11-19 22:09:00','Attended',1,'chest pain','2025-11-21 22:09:48'),(32,19,24,'2025-11-21 22:15:00','Attended',6,'Chest pain','2025-11-21 22:15:18'),(33,20,24,'2025-11-22 11:36:00','Attended',1,'breathing issue','2025-11-22 11:36:24'),(34,21,24,'2025-11-22 12:02:00','Attended',2,'breathing issue','2025-11-22 12:02:09'),(35,10,24,'2025-11-24 17:33:00','Attended',1,'breathing issue','2025-11-24 17:33:41'),(36,20,24,'2025-11-25 11:54:00','Attended',1,'safa','2025-11-25 11:54:35'),(37,10,24,'2025-11-26 15:40:00','Scheduled',1,'chest pain','2025-11-25 15:40:52'),(38,22,24,'2025-11-25 15:44:00','Attended',2,'Chest pain','2025-11-25 15:44:51'),(39,22,24,'2025-12-02 15:49:00','Attended',1,'tumour','2025-11-25 15:49:13'),(40,22,24,'2025-11-30 19:54:00','Attended',1,'TP','2025-11-25 19:55:20'),(41,23,24,'2025-11-29 15:14:00','Attended',1,'Bleeding in ear','2025-11-29 15:14:56');
/*!40000 ALTER TABLE `appointment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bill_items`
--

DROP TABLE IF EXISTS `bill_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bill_items` (
  `Bill_item_id` int NOT NULL AUTO_INCREMENT,
  `Bill_id` int DEFAULT NULL,
  `Item_type` varchar(50) DEFAULT NULL,
  `Ref_id` int DEFAULT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Quantity` int DEFAULT NULL,
  `Unit_price` decimal(10,2) DEFAULT NULL,
  `Total_price` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`Bill_item_id`),
  KEY `fk_billitem_bill` (`Bill_id`),
  CONSTRAINT `fk_billitem_bill` FOREIGN KEY (`Bill_id`) REFERENCES `bills` (`Bill_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bill_items`
--

LOCK TABLES `bill_items` WRITE;
/*!40000 ALTER TABLE `bill_items` DISABLE KEYS */;
INSERT INTO `bill_items` VALUES (2,2,'tablet',16,NULL,3,100.00,345.00),(3,2,'tablet',5,NULL,8,7.00,64.40),(4,3,'tablet',4,NULL,14,10.00,140.00),(5,3,'tablet',5,NULL,12,7.00,84.00),(6,4,'tablet',5,NULL,3,7.00,21.00),(7,4,'tablet',16,NULL,24,100.00,2400.00),(8,5,'liquid',6,NULL,12,10.00,120.00),(9,6,'tablet',4,NULL,28,10.00,280.00),(10,6,'tablet',16,NULL,6,100.00,600.00);
/*!40000 ALTER TABLE `bill_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bills`
--

DROP TABLE IF EXISTS `bills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bills` (
  `Bill_id` int NOT NULL AUTO_INCREMENT,
  `Patient_id` int DEFAULT NULL,
  `Encounter_id` int DEFAULT NULL,
  `Bill_date` date DEFAULT NULL,
  `Total_amt` decimal(10,2) DEFAULT NULL,
  `Amt_paid` decimal(10,2) DEFAULT NULL,
  `Status` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`Bill_id`),
  KEY `fk_bill_patient` (`Patient_id`),
  KEY `fk_bill_encounter` (`Encounter_id`),
  CONSTRAINT `fk_bill_encounter` FOREIGN KEY (`Encounter_id`) REFERENCES `patient_visit` (`Encounter_id`),
  CONSTRAINT `fk_bill_patient` FOREIGN KEY (`Patient_id`) REFERENCES `patients` (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bills`
--

LOCK TABLES `bills` WRITE;
/*!40000 ALTER TABLE `bills` DISABLE KEYS */;
INSERT INTO `bills` VALUES (2,22,44,'2025-11-29',356.00,409.40,'Pending'),(3,23,45,'2025-11-29',224.00,257.60,'Paid'),(4,24,NULL,'2025-11-29',2421.00,2784.15,'Paid'),(5,20,41,'2025-11-29',120.00,138.00,'Paid'),(6,25,NULL,'2025-11-29',880.00,1012.00,'Paid');
/*!40000 ALTER TABLE `bills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `doctors`
--

DROP TABLE IF EXISTS `doctors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctors` (
  `Doctor_id` int NOT NULL AUTO_INCREMENT,
  `Reg_number` varchar(50) DEFAULT NULL,
  `Specialization` varchar(100) DEFAULT NULL,
  `Fee` decimal(10,2) DEFAULT NULL,
  `DOJ` date DEFAULT NULL,
  PRIMARY KEY (`Doctor_id`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `doctors`
--

LOCK TABLES `doctors` WRITE;
/*!40000 ALTER TABLE `doctors` DISABLE KEYS */;
INSERT INTO `doctors` VALUES (24,'11','cardiology',500.00,'2025-11-21');
/*!40000 ALTER TABLE `doctors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `initial_vitals`
--

DROP TABLE IF EXISTS `initial_vitals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `initial_vitals` (
  `Vitals_id` int NOT NULL AUTO_INCREMENT,
  `Encounter_id` int DEFAULT NULL,
  `Patient_id` int NOT NULL,
  `BP` varchar(20) DEFAULT NULL,
  `Heart_rate` int DEFAULT NULL,
  `Temp` decimal(5,2) DEFAULT NULL,
  `Weight` decimal(5,2) DEFAULT NULL,
  `Height` decimal(5,2) DEFAULT NULL,
  `Created_at` datetime DEFAULT NULL,
  PRIMARY KEY (`Vitals_id`),
  KEY `fk_vitals_encounter` (`Encounter_id`),
  KEY `fk_vitals_patient_idx` (`Patient_id`),
  CONSTRAINT `fk_vitals_encounter_new` FOREIGN KEY (`Encounter_id`) REFERENCES `patient_visit` (`Encounter_id`),
  CONSTRAINT `fk_vitals_patient` FOREIGN KEY (`Patient_id`) REFERENCES `patients` (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `initial_vitals`
--

LOCK TABLES `initial_vitals` WRITE;
/*!40000 ALTER TABLE `initial_vitals` DISABLE KEYS */;
INSERT INTO `initial_vitals` VALUES (21,31,10,'120/80',55,33.00,65.00,170.00,'2025-11-21 12:47:59'),(22,32,12,'44',23,23.00,44.00,111.00,'2025-11-21 13:36:38'),(23,33,13,'120/80',22,66.00,55.00,55.00,'2025-11-21 15:13:24'),(24,34,14,'120/80',33,44.00,44.00,165.00,'2025-11-21 16:09:40'),(25,35,17,'43',22,21.00,43.00,34.00,'2025-11-21 21:14:21'),(26,36,18,'120/80',44,44.00,33.00,22.00,'2025-11-21 22:10:03'),(27,37,19,'120/80',44,33.00,22.00,44.00,'2025-11-21 22:15:31'),(28,38,20,'120/80',33,55.00,22.00,44.00,'2025-11-22 11:36:37'),(29,39,21,'120/80',77,95.00,77.00,177.00,'2025-11-22 12:02:39'),(30,40,10,'120/80',67,44.00,65.00,55.00,'2025-11-24 17:33:59'),(31,41,20,'120/80',19,3.30,2.00,3.30,'2025-11-25 11:54:59'),(32,42,22,'120/80',90,95.00,87.00,178.00,'2025-11-25 15:45:11'),(33,43,22,'96',87,99.00,67.00,175.00,'2025-11-25 15:49:37'),(34,44,22,'77',77,77.00,77.00,177.00,'2025-11-25 19:55:41'),(35,45,23,'110/70',87,99.00,75.00,173.00,'2025-11-29 15:15:41');
/*!40000 ALTER TABLE `initial_vitals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `patient_visit`
--

DROP TABLE IF EXISTS `patient_visit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `patient_visit` (
  `Encounter_id` int NOT NULL AUTO_INCREMENT,
  `Patient_id` int DEFAULT NULL,
  `Doctor_id` int DEFAULT NULL,
  `Appointment_id` int DEFAULT NULL,
  `Datetime` datetime DEFAULT NULL,
  `Fee` decimal(10,2) DEFAULT NULL,
  `Diagnosis` varchar(255) DEFAULT NULL,
  `Notes` text,
  `Next_visit` date DEFAULT NULL,
  PRIMARY KEY (`Encounter_id`),
  KEY `fk_visit_patient` (`Patient_id`),
  KEY `fk_visit_doctor` (`Doctor_id`),
  KEY `fk_visit_appointment` (`Appointment_id`),
  CONSTRAINT `fk_visit_appointment` FOREIGN KEY (`Appointment_id`) REFERENCES `appointment` (`Appointment_id`),
  CONSTRAINT `fk_visit_doctor` FOREIGN KEY (`Doctor_id`) REFERENCES `doctors` (`Doctor_id`),
  CONSTRAINT `fk_visit_patient` FOREIGN KEY (`Patient_id`) REFERENCES `patients` (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `patient_visit`
--

LOCK TABLES `patient_visit` WRITE;
/*!40000 ALTER TABLE `patient_visit` DISABLE KEYS */;
INSERT INTO `patient_visit` VALUES (31,10,24,26,'2025-11-21 08:02:03',500.00,'fsa','fsaf',NULL),(32,12,24,27,'2025-11-21 09:17:24',500.00,'fgfh','saaf',NULL),(33,13,24,28,'2025-11-21 09:44:14',500.00,'fsa','dsa',NULL),(34,14,24,29,'2025-11-21 16:33:46',500.00,'sas','dsaf',NULL),(35,17,24,30,'2025-11-21 16:31:44',500.00,'fas','fafa',NULL),(36,18,24,31,'2025-11-21 16:41:19',500.00,'fsaf','daf',NULL),(37,19,24,32,'2025-11-21 16:54:10',500.00,'fsa','fasa',NULL),(38,20,24,33,'2025-11-25 06:10:08',500.00,'fsa','fa','2025-11-30'),(39,21,24,34,'2025-11-22 06:35:27',500.00,'Heart attack','Do cardio, avoid processed foods','2025-11-26'),(40,10,24,35,'2025-11-25 10:09:57',500.00,'aaaaaaaa','bbbbbbbbbbbb','2025-11-30'),(41,20,24,36,'2025-11-29 13:10:53',500.00,'','',NULL),(42,22,24,38,'2025-11-25 10:18:22',500.00,'tumour','avoid politics','2025-12-02'),(43,22,24,39,'2025-11-25 14:24:31',500.00,'diabetes','avoid bussy anand','2025-11-30'),(44,22,24,40,'2025-11-29 09:10:20',500.00,'','','2025-12-06'),(45,23,24,41,'2025-11-29 09:49:21',500.00,'','','2025-12-06');
/*!40000 ALTER TABLE `patient_visit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `patients`
--

DROP TABLE IF EXISTS `patients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `patients` (
  `Patient_id` int NOT NULL AUTO_INCREMENT,
  `Name` varchar(100) DEFAULT NULL,
  `DOB` date DEFAULT NULL,
  `Gender` varchar(20) DEFAULT NULL,
  `Phn_no` varchar(15) DEFAULT NULL,
  `Email` varchar(100) DEFAULT NULL,
  `Address` varchar(255) DEFAULT NULL,
  `Created_at` datetime DEFAULT NULL,
  `Profile_image_URL` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `patients`
--

LOCK TABLES `patients` WRITE;
/*!40000 ALTER TABLE `patients` DISABLE KEYS */;
INSERT INTO `patients` VALUES (10,'aaa','2025-11-21','Male','44434242','aaa@gmail.com','kalapatti',NULL,NULL),(11,'bbb','2025-11-21','Male','11111','bbb@gmail.com','saravanampatti',NULL,NULL),(12,'ddd','2025-11-20','Male','5243','ddd@gmail.com','ffdsa',NULL,NULL),(13,'kkk','2025-11-21','Male','11111','vignesh5656@gmail.com','thudiyalur',NULL,NULL),(14,'vvv','2025-11-21','Male','44434242','das@gmail.com','thudiyalur',NULL,NULL),(15,'ajith','2025-11-21','Male','44434242','ajith@gmail.com','saravanampatti','2025-11-21 20:52:22','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1763738539409-2023-08-05%20(2).png?alt=media&token=68808739-49da-4aba-9e3a-4dce4ddd2e49'),(16,'ajith','2025-11-21','Male','44434242','ajith@gmail.com','saravanampatti','2025-11-21 20:57:37','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1763738854390-2023-08-05%20(2).png?alt=media&token=bddcfaac-0a60-4644-b28a-61397c3ba68d'),(17,'sanjaysanjay','2025-11-21','Male','11111','sanjay123@gmail.com','thudiyalur','2025-11-21 21:11:45','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1763739702597-capture.jpg?alt=media&token=dc002ad9-762a-4e76-93cf-32080b0776c4'),(18,'kumar','2025-11-19','Female','5243','kumar@gmail.com','saravanampatti','2025-11-21 22:08:38','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1763743116977-Screenshot%202025-11-21%20213454.png?alt=media&token=1fbee508-5643-4e08-ac9a-3e2eac68c5c1'),(19,'sanjay1','2025-11-20','Male','44434242','vignesh.2211061@srec.ac.in','saravanampatti','2025-11-21 22:14:57',NULL),(20,'yyy','2025-11-22','Female','11111','yyy@gmail.com','43fafa','2025-11-22 11:36:04',NULL),(21,'ggg','2025-11-22','Female','44434242','ggg@gmail.com','kalapatti','2025-11-22 12:01:51','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1763793109710-Screenshot%202025-11-22%20115541.png?alt=media&token=3b3d6f9b-1d21-4313-af5c-b4a13010e320'),(22,'Vijay','1986-06-04','Male','44434242','vijay@gmail.com','chennai','2025-11-25 15:44:26','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1764065664400-download%20(1).jpeg?alt=media&token=518b8354-2ff8-4918-8740-0eba87363825'),(23,'Ajith Kumar','1975-08-10','Male','987654321','ajith@gmail.com','chennai','2025-11-29 15:13:54','https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/patient-profiles%2F1764409432908-download%20(3).jpeg?alt=media&token=24e53266-04b9-4eb9-bf4d-2ec358174fa8'),(24,'Dhanush',NULL,'Male','9998887776','dhanush@gmail.com','chennai','2025-11-29 15:44:19',NULL),(25,'Vignesh M',NULL,'Male','9998887776','vignesh.2211061@srec.ac.in','kalapatti','2025-11-29 18:44:46',NULL);
/*!40000 ALTER TABLE `patients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment`
--

DROP TABLE IF EXISTS `payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment` (
  `Payment_id` int NOT NULL AUTO_INCREMENT,
  `Bill_id` int DEFAULT NULL,
  `Amt` decimal(10,2) DEFAULT NULL,
  `Payment_method` varchar(50) DEFAULT NULL,
  `Payment_date` date DEFAULT NULL,
  PRIMARY KEY (`Payment_id`),
  KEY `fk_payment_bill` (`Bill_id`),
  CONSTRAINT `fk_payment_bill` FOREIGN KEY (`Bill_id`) REFERENCES `bills` (`Bill_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment`
--

LOCK TABLES `payment` WRITE;
/*!40000 ALTER TABLE `payment` DISABLE KEYS */;
INSERT INTO `payment` VALUES (2,2,409.40,'gpay+cash','2025-11-29'),(3,3,257.60,'gpay','2025-11-29'),(4,4,2784.15,'cash','2025-11-29'),(5,5,138.00,'gpay','2025-11-29'),(6,6,1012.00,'gpay+cash','2025-11-29');
/*!40000 ALTER TABLE `payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescription_frequency`
--

DROP TABLE IF EXISTS `prescription_frequency`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prescription_frequency` (
  `id` int NOT NULL AUTO_INCREMENT,
  `morning` tinyint(1) DEFAULT '0',
  `morning_meal` varchar(10) DEFAULT NULL,
  `afternoon` tinyint(1) DEFAULT '0',
  `afternoon_meal` varchar(10) DEFAULT NULL,
  `evening` tinyint(1) DEFAULT '0',
  `evening_meal` varchar(10) DEFAULT NULL,
  `night` tinyint(1) DEFAULT '0',
  `night_meal` varchar(10) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescription_frequency`
--

LOCK TABLES `prescription_frequency` WRITE;
/*!40000 ALTER TABLE `prescription_frequency` DISABLE KEYS */;
INSERT INTO `prescription_frequency` VALUES (6,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 07:18:16'),(7,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 07:24:24'),(8,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 07:24:40'),(9,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 07:27:35'),(10,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 07:48:48'),(11,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 07:54:48'),(12,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 07:58:51'),(13,0,NULL,0,NULL,0,NULL,0,NULL,'2025-11-21 07:58:51'),(14,0,NULL,0,NULL,0,NULL,0,NULL,'2025-11-21 07:58:51'),(15,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 08:02:03'),(16,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 08:07:17'),(17,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 09:17:24'),(18,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 09:44:14'),(19,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-21 16:31:44'),(20,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 16:33:46'),(21,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-21 16:41:19'),(22,1,'before',1,'after',0,NULL,0,NULL,'2025-11-21 16:54:10'),(23,1,'after',1,'before',0,NULL,0,NULL,'2025-11-22 06:35:31'),(24,1,'after',0,NULL,0,NULL,0,NULL,'2025-11-25 06:10:10'),(25,0,NULL,1,'before',0,NULL,0,NULL,'2025-11-25 10:10:00'),(26,1,'before',0,NULL,0,NULL,0,NULL,'2025-11-25 10:18:24'),(27,0,NULL,0,NULL,1,'after',0,NULL,'2025-11-25 14:24:33'),(28,0,NULL,1,'before',1,'after',1,'before','2025-11-29 09:10:20'),(29,1,'after',0,NULL,0,NULL,1,'before','2025-11-29 09:10:20'),(30,1,'after',0,NULL,0,NULL,1,'after','2025-11-29 09:49:22'),(31,0,NULL,1,'before',1,'before',0,NULL,'2025-11-29 09:49:22'),(32,1,'before',0,NULL,1,'before',0,NULL,'2025-11-29 13:10:53');
/*!40000 ALTER TABLE `prescription_frequency` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescription_items`
--

DROP TABLE IF EXISTS `prescription_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prescription_items` (
  `Prescription_item_id` int NOT NULL AUTO_INCREMENT,
  `Prescription_id` int DEFAULT NULL,
  `Product_id` int DEFAULT NULL,
  `Dosage` varchar(100) DEFAULT NULL,
  `Duration` varchar(100) DEFAULT NULL,
  `Quantity` int DEFAULT NULL,
  `notes_id` int DEFAULT NULL,
  `frequency_id` int DEFAULT NULL,
  PRIMARY KEY (`Prescription_item_id`),
  KEY `fk_presc_item_presc` (`Prescription_id`),
  KEY `fk_presc_item_product` (`Product_id`),
  KEY `fk_presc_item_notes` (`notes_id`),
  KEY `fk_prescription_frequency` (`frequency_id`),
  CONSTRAINT `fk_presc_item_notes` FOREIGN KEY (`notes_id`) REFERENCES `prescription_items_notes` (`notes_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_presc_item_presc` FOREIGN KEY (`Prescription_id`) REFERENCES `prescriptions` (`Prescription_id`),
  CONSTRAINT `fk_presc_item_product` FOREIGN KEY (`Product_id`) REFERENCES `products` (`Product_id`),
  CONSTRAINT `fk_prescription_frequency` FOREIGN KEY (`frequency_id`) REFERENCES `prescription_frequency` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescription_items`
--

LOCK TABLES `prescription_items` WRITE;
/*!40000 ALTER TABLE `prescription_items` DISABLE KEYS */;
INSERT INTO `prescription_items` VALUES (12,30,3,'1','4',1,NULL,19),(13,31,3,'3','5',1,NULL,20),(14,32,3,'3','6',1,NULL,21),(15,33,3,'1','5',1,NULL,22),(16,34,3,'2','4',1,NULL,23),(17,35,3,'2','5',1,NULL,24),(18,36,3,'3','3',1,NULL,25),(19,37,3,'7','7',1,NULL,26),(20,38,3,'6','6',1,NULL,27),(21,39,16,'1','3',1,NULL,28),(22,39,5,'2','4',1,NULL,29),(23,40,4,'1','7',1,NULL,30),(24,40,5,'1','6',1,NULL,31),(25,41,6,'1','6',1,NULL,32);
/*!40000 ALTER TABLE `prescription_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescription_items_notes`
--

DROP TABLE IF EXISTS `prescription_items_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prescription_items_notes` (
  `notes_id` int NOT NULL AUTO_INCREMENT,
  `description` text,
  PRIMARY KEY (`notes_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescription_items_notes`
--

LOCK TABLES `prescription_items_notes` WRITE;
/*!40000 ALTER TABLE `prescription_items_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `prescription_items_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prescriptions`
--

DROP TABLE IF EXISTS `prescriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prescriptions` (
  `Prescription_id` int NOT NULL AUTO_INCREMENT,
  `Encounter_id` int DEFAULT NULL,
  `Doctor_id` int DEFAULT NULL,
  `Patient_id` int DEFAULT NULL,
  `Presc_date_time` datetime DEFAULT NULL,
  `Status` varchar(50) DEFAULT NULL,
  `Image_URL` text,
  PRIMARY KEY (`Prescription_id`),
  KEY `fk_presc_encounter` (`Encounter_id`),
  KEY `fk_presc_doctor` (`Doctor_id`),
  KEY `fk_presc_patient` (`Patient_id`),
  CONSTRAINT `fk_presc_doctor` FOREIGN KEY (`Doctor_id`) REFERENCES `doctors` (`Doctor_id`),
  CONSTRAINT `fk_presc_encounter` FOREIGN KEY (`Encounter_id`) REFERENCES `patient_visit` (`Encounter_id`),
  CONSTRAINT `fk_presc_patient` FOREIGN KEY (`Patient_id`) REFERENCES `patients` (`Patient_id`)
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prescriptions`
--

LOCK TABLES `prescriptions` WRITE;
/*!40000 ALTER TABLE `prescriptions` DISABLE KEYS */;
INSERT INTO `prescriptions` VALUES (19,31,24,10,'2025-11-21 07:18:16',NULL,NULL),(20,31,24,10,'2025-11-21 07:24:24',NULL,NULL),(21,31,24,10,'2025-11-21 07:24:40',NULL,NULL),(22,31,24,10,'2025-11-21 07:27:34',NULL,NULL),(23,31,24,10,'2025-11-21 07:48:48',NULL,NULL),(24,31,24,10,'2025-11-21 07:54:48',NULL,NULL),(25,31,24,10,'2025-11-21 07:58:51',NULL,NULL),(26,31,24,10,'2025-11-21 08:02:03',NULL,NULL),(27,32,24,12,'2025-11-21 08:07:17',NULL,NULL),(28,32,24,12,'2025-11-21 09:17:24',NULL,NULL),(29,33,24,13,'2025-11-21 09:44:14',NULL,NULL),(30,35,24,17,'2025-11-21 16:31:44',NULL,NULL),(31,34,24,14,'2025-11-21 16:33:46',NULL,NULL),(32,36,24,18,'2025-11-21 16:41:19',NULL,NULL),(33,37,24,19,'2025-11-21 16:54:10',NULL,NULL),(34,39,24,21,'2025-11-22 06:35:30',NULL,'https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/prescription-images%2F39-RX-1763793327875?alt=media&token=ece83b76-ef68-48c1-aa98-36e6c9168253'),(35,38,24,20,'2025-11-25 06:10:10',NULL,'https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/prescription-images%2F38-RX-1764051008227?alt=media&token=6f2eda9c-615b-4701-ad88-2f0515b2fa89'),(36,40,24,10,'2025-11-25 10:10:00',NULL,'https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/prescription-images%2F40-RX-1764065397555?alt=media&token=65c3617f-8f42-40d7-adbe-432a290c318f'),(37,42,24,22,'2025-11-25 10:18:24',NULL,'https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/prescription-images%2F42-RX-1764065902448?alt=media&token=5da26016-c044-400a-bef0-0b9958e590f2'),(38,43,24,22,'2025-11-25 14:24:32',NULL,'https://firebasestorage.googleapis.com/v0/b/hospital-crm-thangam-clinic.firebasestorage.app/o/prescription-images%2F43-RX-1764080671275?alt=media&token=381bb0f8-a5c1-4a8f-8be2-f6e4e42a8502'),(39,44,24,22,'2025-11-29 09:10:20',NULL,NULL),(40,45,24,23,'2025-11-29 09:49:21',NULL,NULL),(41,41,24,20,'2025-11-29 13:10:53',NULL,NULL);
/*!40000 ALTER TABLE `prescriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_batches`
--

DROP TABLE IF EXISTS `product_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_batches` (
  `Batch_id` int NOT NULL AUTO_INCREMENT,
  `Product_id` int DEFAULT NULL,
  `Vendor_id` int DEFAULT NULL,
  `Batch_num` varchar(50) DEFAULT NULL,
  `Exp_date` date DEFAULT NULL,
  `Quantity_on_hand` int DEFAULT NULL,
  `Purchase_cost` decimal(10,2) DEFAULT NULL,
  `Received_date` date DEFAULT NULL,
  PRIMARY KEY (`Batch_id`),
  KEY `fk_batch_product` (`Product_id`),
  KEY `fk_batch_vendor` (`Vendor_id`),
  CONSTRAINT `fk_batch_product` FOREIGN KEY (`Product_id`) REFERENCES `products` (`Product_id`),
  CONSTRAINT `fk_batch_vendor` FOREIGN KEY (`Vendor_id`) REFERENCES `vendors` (`Vendor_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_batches`
--

LOCK TABLES `product_batches` WRITE;
/*!40000 ALTER TABLE `product_batches` DISABLE KEYS */;
INSERT INTO `product_batches` VALUES (1,3,1,'PO-1','2027-11-26',100,0.00,'2025-11-26'),(2,4,1,'PO-2','2027-11-26',600,0.00,'2025-11-26'),(3,6,6,'PO-4','2027-11-26',200,0.00,'2025-11-26'),(4,6,6,'PO-5','2027-11-26',200,0.00,'2025-11-26'),(8,8,7,'A1','2025-12-06',100,600.00,'2025-11-26'),(9,14,8,'S1','2026-01-15',500,25000.00,'2025-11-27'),(10,15,8,'M3','2025-12-07',1000,5000.00,'2025-11-27'),(11,16,5,'R3','2031-12-30',10,1000.00,'2025-11-27'),(12,17,9,'BM3','2029-11-23',1000,10000.00,'2025-11-27'),(13,16,5,'PENDING-PO-13',NULL,3,300.00,'2025-11-27');
/*!40000 ALTER TABLE `product_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `Product_id` int NOT NULL AUTO_INCREMENT,
  `Name` varchar(100) DEFAULT NULL,
  `Manufacturer` varchar(100) DEFAULT NULL,
  `Strength` varchar(50) DEFAULT NULL,
  `Form` varchar(50) DEFAULT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Unit_price` decimal(10,2) DEFAULT NULL,
  `Reorder_level` int DEFAULT NULL,
  PRIMARY KEY (`Product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (3,'dolo','hariharan','500mg','liquid','fsafa',22.00,2),(4,'paracetamol','paracetamol and company','600mg','tablet','Paracetamol (also known as acetaminophen in the U.S., Canada, and Japan, with brand names including Tylenol and Panadol) is a widely used over-the-counter medication primarily for pain relief and fever reduction.',10.00,2),(5,'Crocin','Pharma','300','tablet','Pending Order',7.00,0),(6,'nclin','vendor1','200g','liquid','Pending Order',10.00,0),(7,'Product5','manf5','5000','tablet','',5.00,2),(8,'product6','manf6','600mg','tablet','NAA',6.00,2),(9,'PRODUCT7','manf7','700mg','tablet','faa',70.00,2),(10,'product8','manf8','800mg','tablet','haa',8.00,2),(11,'product9','manf9','900mg','tablet','iaa',9.00,2),(12,'product10','manf10','1000mg','tablet','jaa',10.00,2),(13,'product11','manf11','1100mg','tablet','kaa',11.00,2),(14,'Glucose','steve and company','500ml','liquid','Pending Order',50.00,0),(15,'mask','steve and company','n/a','n/a','Pending Order',5.00,0),(16,'ricin','Pharma','10mg','tablet','go to hell',100.00,0),(17,'Black mask','hari and company','n/a','n/a','n/a',10.00,0);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_orders`
--

DROP TABLE IF EXISTS `purchase_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders` (
  `Po_id` int NOT NULL AUTO_INCREMENT,
  `Vendor_id` int DEFAULT NULL,
  `Order_date` date DEFAULT NULL,
  `Expected_delivery` date DEFAULT NULL,
  `Status` varchar(50) DEFAULT NULL,
  `Vendor_product_id` int DEFAULT NULL,
  PRIMARY KEY (`Po_id`),
  KEY `fk_po_vendor` (`Vendor_id`),
  KEY `fk_po_vp` (`Vendor_product_id`),
  CONSTRAINT `fk_po_vendor` FOREIGN KEY (`Vendor_id`) REFERENCES `vendors` (`Vendor_id`),
  CONSTRAINT `fk_po_vp` FOREIGN KEY (`Vendor_product_id`) REFERENCES `vendor_products` (`Vendor_product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_orders`
--

LOCK TABLES `purchase_orders` WRITE;
/*!40000 ALTER TABLE `purchase_orders` DISABLE KEYS */;
INSERT INTO `purchase_orders` VALUES (1,1,'2025-11-26','2025-11-27','true',NULL),(2,1,'2025-11-26','2025-12-03','true',NULL),(3,5,'2025-11-26','2025-11-30','false',NULL),(4,6,'2025-11-26','2025-12-04','true',NULL),(5,6,'2025-11-26','2025-12-07','true',NULL),(6,1,'2025-11-26','2025-11-29','delivered',NULL),(7,1,'2025-11-26','2025-12-02','ordered',NULL),(8,7,'2025-11-26','2025-12-06','received',NULL),(9,8,'2025-11-27','2025-12-11','received',NULL),(10,8,'2025-11-27','2025-12-01','received',NULL),(11,5,'2025-11-27','2025-11-28','received',8),(12,9,'2025-11-27','2025-11-28','received',9),(13,5,'2025-11-27','2025-11-30','delivered',8);
/*!40000 ALTER TABLE `purchase_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_orders_items`
--

DROP TABLE IF EXISTS `purchase_orders_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders_items` (
  `Po_item_id` int NOT NULL AUTO_INCREMENT,
  `Po_id` int DEFAULT NULL,
  `Product_id` int DEFAULT NULL,
  `Quantity_ordered` int DEFAULT NULL,
  `Unit_cost` decimal(10,2) DEFAULT NULL,
  `Quantity_received` int DEFAULT NULL,
  `Batch_number` varchar(50) DEFAULT NULL,
  `Expiry_date` date DEFAULT NULL,
  PRIMARY KEY (`Po_item_id`),
  KEY `fk_po_item_po` (`Po_id`),
  KEY `fk_po_item_product` (`Product_id`),
  CONSTRAINT `fk_po_item_po` FOREIGN KEY (`Po_id`) REFERENCES `purchase_orders` (`Po_id`),
  CONSTRAINT `fk_po_item_product` FOREIGN KEY (`Product_id`) REFERENCES `products` (`Product_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_orders_items`
--

LOCK TABLES `purchase_orders_items` WRITE;
/*!40000 ALTER TABLE `purchase_orders_items` DISABLE KEYS */;
INSERT INTO `purchase_orders_items` VALUES (1,1,3,100,2.00,100,NULL,NULL),(2,2,4,600,4.00,600,NULL,NULL),(3,3,5,400,7.00,0,NULL,NULL),(4,4,6,200,10.00,200,NULL,NULL),(5,5,6,200,10.00,200,NULL,NULL),(6,6,3,700,2.00,0,NULL,NULL),(7,7,3,800,2.00,0,NULL,NULL),(8,8,8,100,6.00,100,'A1','2025-12-06'),(9,9,14,500,50.00,500,'S1','2026-01-15'),(10,10,15,1000,5.00,1000,'M3','2025-12-07'),(11,11,16,10,100.00,10,'R3','2031-12-30'),(12,12,17,1000,10.00,1000,'BM3','2029-11-23'),(13,13,16,3,100.00,0,NULL,NULL);
/*!40000 ALTER TABLE `purchase_orders_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staffs`
--

DROP TABLE IF EXISTS `staffs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staffs` (
  `Staff_id` int NOT NULL AUTO_INCREMENT,
  `Role_id` int DEFAULT NULL,
  `Name` varchar(100) DEFAULT NULL,
  `Phn_number` varchar(15) DEFAULT NULL,
  `Email` varchar(100) DEFAULT NULL,
  `Password` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`Staff_id`),
  KEY `fk_staffs_role` (`Role_id`),
  CONSTRAINT `fk_staffs_role` FOREIGN KEY (`Role_id`) REFERENCES `staffs_role` (`Role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staffs`
--

LOCK TABLES `staffs` WRITE;
/*!40000 ALTER TABLE `staffs` DISABLE KEYS */;
INSERT INTO `staffs` VALUES (21,8,'Vignesh M','9597508087','vignesh123@gmail.com',NULL,NULL),(22,8,'Vignesh M','9597508087','vignesh123@gmail.com',NULL,NULL),(23,7,'Alex M','9597508087','alex@gmail.com',NULL,NULL),(24,8,'Vignesh M','9597508087','vignesh@gmail.com',NULL,NULL),(27,10,'sanjay vignesh','3333444455','sanjay@gmail.com',NULL,NULL);
/*!40000 ALTER TABLE `staffs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `staffs_role`
--

DROP TABLE IF EXISTS `staffs_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staffs_role` (
  `Role_id` int NOT NULL AUTO_INCREMENT,
  `Role_name` varchar(100) DEFAULT NULL,
  `Permission` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`Role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `staffs_role`
--

LOCK TABLES `staffs_role` WRITE;
/*!40000 ALTER TABLE `staffs_role` DISABLE KEYS */;
INSERT INTO `staffs_role` VALUES (7,'receptionist',NULL),(8,'doctor',NULL),(10,'pharmacy',NULL);
/*!40000 ALTER TABLE `staffs_role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `stock_ledger`
--

DROP TABLE IF EXISTS `stock_ledger`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_ledger` (
  `Ledger_id` int NOT NULL AUTO_INCREMENT,
  `Batch_id` int DEFAULT NULL,
  `Product_id` int DEFAULT NULL,
  `Change_type` varchar(50) DEFAULT NULL,
  `Quantity_change` int DEFAULT NULL,
  `New_quantity_on_hand` int DEFAULT NULL,
  `Ref_id` int DEFAULT NULL,
  `Created_at` datetime DEFAULT NULL,
  PRIMARY KEY (`Ledger_id`),
  KEY `fk_ledger_batch` (`Batch_id`),
  KEY `fk_ledger_product` (`Product_id`),
  CONSTRAINT `fk_ledger_batch` FOREIGN KEY (`Batch_id`) REFERENCES `product_batches` (`Batch_id`),
  CONSTRAINT `fk_ledger_product` FOREIGN KEY (`Product_id`) REFERENCES `products` (`Product_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_ledger`
--

LOCK TABLES `stock_ledger` WRITE;
/*!40000 ALTER TABLE `stock_ledger` DISABLE KEYS */;
/*!40000 ALTER TABLE `stock_ledger` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vendor_products`
--

DROP TABLE IF EXISTS `vendor_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendor_products` (
  `Vendor_product_id` int NOT NULL AUTO_INCREMENT,
  `Vendor_id` int NOT NULL,
  `Product_Name` varchar(255) DEFAULT NULL,
  `Form` varchar(100) DEFAULT NULL,
  `Strength` varchar(100) DEFAULT NULL,
  `Price` decimal(10,2) DEFAULT NULL,
  `Manufacturer` varchar(255) DEFAULT NULL,
  `Stock` int DEFAULT NULL,
  `Description` text,
  PRIMARY KEY (`Vendor_product_id`),
  KEY `fk_vp_vendor` (`Vendor_id`),
  CONSTRAINT `fk_vp_vendor` FOREIGN KEY (`Vendor_id`) REFERENCES `vendors` (`Vendor_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vendor_products`
--

LOCK TABLES `vendor_products` WRITE;
/*!40000 ALTER TABLE `vendor_products` DISABLE KEYS */;
INSERT INTO `vendor_products` VALUES (1,1,'Paracetamol','liquid','500mg',4.00,'medco',100,'nothing special'),(2,1,'dolo','tablet','250mg',2.00,'medco',400,'Easy to die'),(3,5,'Crocin','tablet','300',7.00,'Pharma',200,'n/a'),(4,6,'nclin','liquid','200g',10.00,'vendor1',100,'sa'),(5,7,'product6','tablet','600mg',6.00,'manf6',100,'faa'),(6,8,'Glucose','liquid','500ml',50.00,'steve and company',500,'Gives you wings'),(7,8,'mask','n/a','n/a',5.00,'steve and company',1000,'die soon'),(8,5,'ricin','tablet','10mg',100.00,'Pharma',10,'go to hell'),(9,9,'Black mask','n/a','n/a',10.00,'hari and company',1000,'n/a');
/*!40000 ALTER TABLE `vendor_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vendors`
--

DROP TABLE IF EXISTS `vendors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vendors` (
  `Vendor_id` int NOT NULL AUTO_INCREMENT,
  `Name` varchar(100) DEFAULT NULL,
  `Contact_person` varchar(100) DEFAULT NULL,
  `Phone` varchar(15) DEFAULT NULL,
  `Email` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`Vendor_id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vendors`
--

LOCK TABLES `vendors` WRITE;
/*!40000 ALTER TABLE `vendors` DISABLE KEYS */;
INSERT INTO `vendors` VALUES (1,'medco','john','1234567890','john@gmail.com'),(5,'Pharma','Walter','7777777777','walter@gmail.com'),(6,'vendor1','white','2222222','white@gmail.com'),(7,'Vendor2','contact2','2222222222','contact2@gmail.com'),(8,'Steve and company','Steve','8888877777','steve@gmail.com'),(9,'HARI AND COMPANY','HARI','7777777777','hari@gmail.com');
/*!40000 ALTER TABLE `vendors` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-29 18:54:58
