CREATE DATABASE IF NOT EXISTS software;
USE software;

-- 1. CREACIÓN DE TABLAS

CREATE TABLE IF NOT EXISTS estado_sala (
    id_estado INT PRIMARY KEY NOT NULL,
    nombre_estado VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS tipo_usuario (
    id_tipo INT PRIMARY KEY NOT NULL,
    nombre_tipo VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS usuario (
    rut_usuario INT PRIMARY KEY NOT NULL,
    nombre_usuario VARCHAR(100),
    apellido1 VARCHAR(100),
    apellido2 VARCHAR(100),
    correo VARCHAR(100),
    contrasena VARCHAR(100),
    id_tipo INT NOT NULL,
    foto_perfil LONGTEXT DEFAULT NULL,
    FOREIGN KEY (id_tipo) REFERENCES tipo_usuario(id_tipo)
);

CREATE TABLE IF NOT EXISTS sala (
    id_sala INT AUTO_INCREMENT PRIMARY KEY NOT NULL,
    nombre_sala VARCHAR(50),
    capacidad INT DEFAULT 0,
    ubicacion VARCHAR(100),
    equipamiento TEXT,
    foto_url TEXT,
    id_estado INT NOT NULL,
    FOREIGN KEY (id_estado) REFERENCES estado_sala(id_estado)
);

CREATE TABLE IF NOT EXISTS reserva (
    id INT AUTO_INCREMENT PRIMARY KEY,
    rut_usuario INT NOT NULL,
    id_sala INT NOT NULL,
    fecha DATE,
    hora_inicio TIME,
    hora_fin TIME,
    motivo TEXT DEFAULT NULL,
    estado VARCHAR(50),
    google_event_id VARCHAR(255) DEFAULT NULL,
    ms_event_id TEXT DEFAULT NULL,
    recordatorio_enviado TINYINT(1) DEFAULT 0,
    FOREIGN KEY (rut_usuario) REFERENCES usuario(rut_usuario),
    FOREIGN KEY (id_sala) REFERENCES sala(id_sala)
);

CREATE TABLE IF NOT EXISTS favoritos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    rut_usuario INT NOT NULL,
    id_sala INT NOT NULL,
    UNIQUE KEY unique_fav (rut_usuario, id_sala),
    FOREIGN KEY (rut_usuario) REFERENCES usuario(rut_usuario) ON DELETE CASCADE,
    FOREIGN KEY (id_sala) REFERENCES sala(id_sala) ON DELETE CASCADE
);

-- 2. DATOS DE DEMOSTRACIÓN (FICTICIOS)

INSERT IGNORE INTO estado_sala VALUES
(1, 'Disponible'),
(2, 'Ocupada');

INSERT IGNORE INTO tipo_usuario VALUES
(1, 'Administrador'),
(2, 'Estudiante'),
(3, 'Profesor'),
(4, 'Administrativo');

-- Contraseña de demostración para todos los usuarios demo: demo1234 (bcrypt)
INSERT IGNORE INTO usuario VALUES
(11111111, 'Alex', 'Admin', 'Demo', 'admin@demo.local', '$2b$10$K8vh2fePws2gS.mbco/cxuuMCon8oWMy8R72o.6ir8BVLAgalsb1W', 1, NULL),
(22222222, 'Camila', 'Estudiante', 'Demo', 'estudiante@demo.local', '$2b$10$K8vh2fePws2gS.mbco/cxuuMCon8oWMy8R72o.6ir8BVLAgalsb1W', 2, NULL),
(33333333, 'Diego', 'Docente', 'Demo', 'profesor@demo.local', '$2b$10$K8vh2fePws2gS.mbco/cxuuMCon8oWMy8R72o.6ir8BVLAgalsb1W', 3, NULL),
(44444444, 'Sofía', 'Coordinación', 'Demo', 'administrativo@demo.local', '$2b$10$K8vh2fePws2gS.mbco/cxuuMCon8oWMy8R72o.6ir8BVLAgalsb1W', 4, NULL);

INSERT IGNORE INTO sala VALUES
(1, 'Sala 101', 30, 'Piso 1', 'Proyector, Wi-Fi, Pizarra acrílica', NULL, 1),
(2, 'Laboratorio 201', 40, 'Piso 2', 'Estaciones de trabajo, Proyector, Wi-Fi', NULL, 1),
(3, 'Sala de Estudio A', 6, 'Piso 1', 'Pizarra, Pantalla TV, Wi-Fi', NULL, 1),
(4, 'Sala de Reuniones B', 12, 'Piso 2', 'Videoconferencia, Pantalla TV, Wi-Fi', NULL, 1);

-- 3. TRIGGERS DE VALIDACIÓN DE SOLAPAMIENTO Y ESTADO DE SALA

DELIMITER $$

DROP TRIGGER IF EXISTS validar_reserva_superpuesta_insert$$
CREATE TRIGGER validar_reserva_superpuesta_insert
BEFORE INSERT ON reserva
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM reserva
        WHERE id_sala = NEW.id_sala
          AND fecha = NEW.fecha
          AND estado != 'Cancelada'
          AND (NEW.hora_inicio < hora_fin AND NEW.hora_fin > hora_inicio)
    ) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'La sala ya está reservada o bloqueada en este horario';
    END IF;
END$$

DROP TRIGGER IF EXISTS validar_reserva_superpuesta_update$$
CREATE TRIGGER validar_reserva_superpuesta_update
BEFORE UPDATE ON reserva
FOR EACH ROW
BEGIN
    IF (NEW.fecha != OLD.fecha OR NEW.hora_inicio != OLD.hora_inicio OR
        NEW.hora_fin != OLD.hora_fin OR NEW.id_sala != OLD.id_sala)
        AND NEW.estado != 'Cancelada' THEN
        IF EXISTS (
            SELECT 1 FROM reserva
            WHERE id_sala = NEW.id_sala
              AND fecha = NEW.fecha
              AND id != OLD.id
              AND estado != 'Cancelada'
              AND (NEW.hora_inicio < hora_fin AND NEW.hora_fin > hora_inicio)
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La sala ya está reservada o bloqueada en este horario (Conflicto al editar)';
        END IF;
    END IF;
END$$

DROP TRIGGER IF EXISTS actualizar_estado_sala_reservada$$
CREATE TRIGGER actualizar_estado_sala_reservada
AFTER INSERT ON reserva
FOR EACH ROW
BEGIN
    UPDATE sala
    SET id_estado = 2
    WHERE id_sala = NEW.id_sala;
END$$

DROP TRIGGER IF EXISTS actualizar_estado_sala_cancelada$$
CREATE TRIGGER actualizar_estado_sala_cancelada
AFTER UPDATE ON reserva
FOR EACH ROW
BEGIN
    IF NEW.estado = 'Cancelada' THEN
        UPDATE sala
        SET id_estado = 1
        WHERE id_sala = NEW.id_sala;
    END IF;
END$$

DELIMITER ;

-- 4. RESERVAS DE EJEMPLO

INSERT INTO reserva (rut_usuario, id_sala, fecha, hora_inicio, hora_fin, estado, motivo) VALUES
(11111111, 1, CURDATE(), '10:00:00', '12:00:00', 'Confirmada', 'Clase de Programación'),
(22222222, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:00:00', '11:00:00', 'Confirmada', 'Laboratorio de Base de Datos'),
(33333333, 3, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '14:00:00', '16:00:00', 'Pendiente', 'Reunión de equipo');
