'use strict';

module.exports = (sequelize, DataTypes) => {
  const Board = sequelize.define(
    'Board',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      project_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Judul board wajib diisi' },
        },
      },
      position: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      tableName: 'boards',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  Board.associate = (models) => {
    Board.belongsTo(models.Project, {
      foreignKey: 'project_id',
      as: 'project',
    });
    Board.hasMany(models.Task, {
      foreignKey: 'board_id',
      as: 'tasks',
      onDelete: 'CASCADE',
    });
  };

  return Board;
};
