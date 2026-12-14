Feature: Home page
  The home page leads into the two books.

  Scenario: Starting with book I
    Given I open "/"
    Then I see the heading "Dos cuerpos cualesquiera se atraen"
    When I click the exact link "Abrir el libro I"
    Then the URL matches "/gravity$"
    And I see the heading "Libro I. La gravedad, paso a paso"

  Scenario: Opening book II
    Given I open "/"
    When I click the link "Abrir el libro II"
    Then the URL matches "/orbits$"
    And I see the heading "Libro II. El problema de los tres cuerpos"

  Scenario: The home page states the law before anything else
    Given I open "/"
    Then I see the heading "Dos cuerpos cualesquiera se atraen con una fuerza proporcional al producto de sus masas"
    And I see the text "Un libro interactivo sobre la gravitación de Newton y el problema de los tres cuerpos"

  @desktop
  Scenario Outline: The index of book I leads to <chapter>
    Given I open "/"
    And I look inside the article "Libro I. La gravedad, paso a paso"
    When I click the link "<chapter>"
    Then the URL matches "/gravity#<anchor>$"
    And I see the section heading "<chapter>" in view

    Examples:
      | chapter                          | anchor    |
      | Todo atrae a todo                | chapter-1 |
      | Masa y distancia                 | chapter-2 |
      | Peso y caída libre               | chapter-3 |
      | Caer sin llegar nunca: la órbita | chapter-4 |
      | De la manzana a los planetas     | chapter-5 |
      | Ligados o libres: la energía     | energy    |
      | Breve historia de una ley        | history   |
      | Hasta dónde llega Newton         | limits    |

  @desktop
  Scenario: The index of book II opens an orbit
    Given I open "/"
    And I look inside the article "Libro II. El problema de los tres cuerpos"
    When I click the link "Butterfly I"
    Then the URL matches "/orbits/butterfly-i$"
    And I see the heading "Butterfly I"

  @mobile
  Scenario: On a phone the home page keeps only the book links
    Given I open "/"
    Then I see the exact link "Abrir el libro I"
    And I do not see the link "Butterfly I"
    And I do not see the link "Todo atrae a todo"
